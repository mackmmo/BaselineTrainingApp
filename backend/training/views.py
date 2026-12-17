import json
from django.conf import settings
from django.utils.crypto import constant_time_compare
from django.views.decorators.cache import never_cache
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.http import require_http_methods
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError as ApiValidationError
from rest_framework.generics import get_object_or_404
from .models import LibraryExercise
from .serializers import LibraryExerciseSerializer, GoalSerializer
from .models import Cycle, Workout, Session, Assessment, TrainingGoal
from .serializers import (
    CycleSerializer,
    WorkoutSerializer,
    SessionSerializer,
    AssessmentSerializer,
    TrainingGoalSerializer,
)


@require_http_methods(['GET', 'POST', 'DELETE'])
@never_cache
def auth(request):
    if request.method == 'GET':
        return JsonResponse(
            {
                'csrf': get_token(request),
                'user': request.user.username if request.user.is_authenticated else None,
                'signup_code_required': bool(settings.SIGNUP_CODE) or not settings.DEBUG,
            }
        )
    if request.method == 'DELETE':
        logout(request)
        return JsonResponse({'user': None, 'csrf': get_token(request)})
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError('Expected a JSON object.')
        username, password = data.get('username', ''), data.get('password', '')
        if (
            not isinstance(username, str)
            or not isinstance(password, str)
            or not username.strip()
            or len(username) > 150
        ):
            raise ValueError('Enter a valid username and password.')
        if data.get('register'):
            supplied_code = data.get('signup_code', '')
            if (settings.SIGNUP_CODE or not settings.DEBUG) and (
                not settings.SIGNUP_CODE
                or not isinstance(supplied_code, str)
                or not constant_time_compare(supplied_code, settings.SIGNUP_CODE)
            ):
                return JsonResponse({'detail': 'A valid signup code is required.'}, status=403)
            validate_password(password, User(username=username))
            User.objects.create_user(username=username, password=password)
        user = authenticate(request, username=username, password=password)
        if not user:
            return JsonResponse({'detail': 'Incorrect username or password.'}, status=400)
        login(request, user)
        return JsonResponse({'user': user.username, 'csrf': get_token(request)})
    except (ValueError, ValidationError, IntegrityError) as exc:
        message = (
            'That username is already taken.'
            if isinstance(exc, IntegrityError)
            else '; '.join(getattr(exc, 'messages', [str(exc)]))
        )
        return JsonResponse({'detail': message}, status=400)


def health(request):
    return JsonResponse({'status': 'ok'})


class OwnedViewSet(viewsets.ModelViewSet):
    def get_queryset(self):
        return self.queryset.filter(user=self.request.user).order_by('id')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class GoalViewSet(OwnedViewSet):
    queryset = TrainingGoal.objects.all()
    serializer_class = GoalSerializer


class CycleViewSet(OwnedViewSet):
    queryset = Cycle.objects.all()
    serializer_class = CycleSerializer


class LibraryExerciseViewSet(OwnedViewSet):
    queryset = LibraryExercise.objects.select_related('user')
    serializer_class = LibraryExerciseSerializer

    @action(detail=False, methods=['get'])
    def shared(self, request):
        rows = self.queryset.filter(is_shared=True).exclude(user=request.user).order_by('-id')
        return Response(self.get_serializer(rows, many=True).data)


class WorkoutViewSet(OwnedViewSet):
    queryset = Workout.objects.select_related('user')
    serializer_class = WorkoutSerializer

    @action(detail=False, methods=['get'])
    def shared(self, request):
        workouts = (
            self.queryset.filter(is_shared=True).exclude(user=request.user).order_by('name', 'id')
        )
        return Response(self.get_serializer(workouts, many=True).data)


class SessionViewSet(OwnedViewSet):
    queryset = Session.objects.all()
    serializer_class = SessionSerializer

    def perform_create(self, serializer):
        start = serializer.validated_data.pop('start_now', False)
        state = dict(
            status='in_progress' if start else 'planned',
            unplanned=start,
            timer={},
            actual_minutes=None,
            effort=None,
        )
        if start:
            from django.utils import timezone

            now = int(timezone.now().timestamp() * 1000)
            state['timer'] = dict(
                elapsed_ms=0, started_at=now, running_since=now, stopped_at=None, updated_at=now
            )
        if serializer.validated_data.get('kind') == 'climbing':
            if self.request.data.get('workout_id') is not None:
                raise ApiValidationError('Climbing sessions do not use a workout template.')
            location = serializer.validated_data.get('climbing_location', '')
            style = serializer.validated_data['climbing_type']
            location_label = 'Gym' if location == 'indoor' else location.title()
            name = (
                serializer.validated_data.get('name')
                or serializer.validated_data.get('scope_name')
                or f'{location_label} {style}'.strip()
            )
            serializer.save(
                user=self.request.user,
                name=name,
                category='Climbing',
                minutes=serializer.validated_data.get('minutes', 0),
                exercises=[],
                results=[],
                climbs=[],
                **state,
            )
            return
        workout_id = self.request.data.get('workout_id')
        if not isinstance(workout_id, int):
            raise ApiValidationError('Select a workout.')
        workout = get_object_or_404(Workout, pk=workout_id, user=self.request.user)
        if start and not workout.exercises:
            raise ApiValidationError('Choose a workout with exercises.')
        from django.db import transaction
        from .session_structure import snapshot, project

        with transaction.atomic():
            session = serializer.save(
                user=self.request.user,
                name=workout.name,
                category=workout.category,
                minutes=workout.minutes,
                exercises=workout.exercises,
                results=[],
                **state,
            )
            block = snapshot(session, workout)
            project(session, [block])

    @action(detail=False, methods=['delete'], url_path='planned-day')
    def delete_planned_day(self, request):
        from datetime import date
        from django.db import transaction
        from .models import SessionWorkout

        try:
            day = date.fromisoformat(request.data.get('date', ''))
        except (TypeError, ValueError):
            raise ApiValidationError('Enter a valid date.')
        cycle = request.data.get('cycle')
        if cycle is not None and (type(cycle) is not int or cycle <= 0):
            raise ApiValidationError('Invalid cycle.')
        with transaction.atomic():
            # Require the exact plan the user confirmed, including nested workouts.
            def planned(model, key):
                records = model.objects.select_for_update().filter(
                    user=request.user, date=day, status='planned'
                )
                if cycle is not None:
                    records = records.filter(cycle_id=cycle)
                ids = sorted(records.values_list('id', flat=True))
                if ids != request.data.get(key):
                    raise ApiValidationError('The plan changed. Refresh and try again.')
                return ids

            sessions = planned(Session, 'sessions')
            assessments = planned(Assessment, 'assessments')
            blocks = SessionWorkout.objects.select_for_update().filter(
                session_id__in=sessions, dropped=False
            )
            if not (sessions or assessments) or sorted(
                blocks.values_list('id', flat=True)
            ) != request.data.get('workouts'):
                raise ApiValidationError('The plan changed. Refresh and try again.')
            Session.objects.filter(pk__in=sessions, user=request.user, status='planned').delete()
            Assessment.objects.filter(
                pk__in=assessments, user=request.user, status='planned'
            ).delete()
        return Response(status=204)

    @action(detail=True, methods=['get'], url_path='route-names')
    def route_names(self, request, pk=None):
        session = self.get_object()
        if session.kind != 'climbing':
            raise ApiValidationError('Choose a climbing session.')
        query = request.query_params.get('q', '').strip().casefold()
        if not query:
            return Response([])
        history = (
            self.get_queryset()
            .filter(
                kind='climbing',
                climbing_type=session.climbing_type,
                climbing_location=session.climbing_location,
                board_type=session.board_type,
            )
            .exclude(climbs=[])
            .order_by('-date', '-id')
            .values_list('climbs', flat=True)
        )
        suggestions = {}
        system = 'v' if session.climbing_type == 'bouldering' else 'yds'
        for climbs in history.iterator():
            for row in reversed(climbs):
                name = row.get('name', '').strip()
                key = name.casefold()
                if query not in key or key in suggestions or row.get('grade_system') != system:
                    continue
                suggestions[key] = {
                    'name': name,
                    'grade': row['grade'],
                    'tags': row.get('tags', []),
                }
                if len(suggestions) == 8:
                    return Response(list(suggestions.values()))
        return Response(list(suggestions.values()))

    @action(detail=True, methods=['post'], url_path='abort')
    def abort(self, request, pk=None):
        from django.db import transaction
        from django.utils import timezone

        with transaction.atomic():
            session = get_object_or_404(
                Session.objects.select_for_update(), pk=pk, user=request.user
            )
            if session.status == 'completed':
                raise ApiValidationError('Completed sessions cannot be aborted.')
            if session.status == 'in_progress':
                if session.unplanned:
                    session.delete()
                    return Response(status=204)
                session.status = 'planned'
                session.timer = {
                    'elapsed_ms': 0,
                    'started_at': None,
                    'stopped_at': None,
                    'running_since': None,
                    'updated_at': int(timezone.now().timestamp() * 1000),
                }
                session.actual_minutes = None
                session.effort = None
                session.climbs = []
                session.results = [{'done': False, 'actual': ''} for _ in session.exercises]
                for block in session.workout_blocks.all():
                    block.results = [{'done': False, 'actual': ''} for _ in block.exercises]
                    block.save(update_fields=['results'])
                session.save(
                    update_fields=[
                        'status',
                        'timer',
                        'actual_minutes',
                        'effort',
                        'climbs',
                        'results',
                    ]
                )
            return Response(self.get_serializer(session).data)

    @action(detail=True, methods=['get', 'post'], url_path='check-in')
    def check_in(self, request, pk=None):
        from .checkins import CheckInInput, due_checkin
        from .models import TrainingCheckIn
        from django.db import transaction
        from django.utils import timezone
        from rest_framework import serializers

        session = self.get_object()
        if request.method == 'GET':
            date = serializers.DateField().run_validation(request.query_params.get('date'))
            if abs((date - timezone.now().date()).days) > 1:
                raise ApiValidationError('Use today’s local date.')
            due = due_checkin(session, date)
            return Response(
                {
                    'due': bool(due),
                    **(
                        {
                            'cycle_name': due['cycle'].name,
                            'week_start': due['week_start'],
                            'scheduled_date': due['scheduled_date'],
                        }
                        if due
                        else {}
                    ),
                }
            )
        payload = CheckInInput(data=request.data, context={'request': request})
        payload.is_valid(raise_exception=True)
        data = dict(payload.validated_data)
        date = data.pop('date')
        with transaction.atomic():
            # A user lock serializes two simultaneous starts in the same cycle week.
            User.objects.select_for_update().get(pk=request.user.pk)
            due = due_checkin(session, date)
            if not due:
                return Response({'due': False})
            if data['skipped']:
                data = {'skipped': True}
            row = TrainingCheckIn.objects.create(
                user=request.user, session=session, recorded_date=date, **due, **data
            )
        return Response({'id': row.id, 'due': False})

    @action(detail=True, methods=['post'], url_path='workouts')
    def edit_workouts(self, request, pk=None):
        from django.db import transaction
        from .session_structure import blocks_for, snapshot, project

        with transaction.atomic():
            session = get_object_or_404(
                Session.objects.select_for_update(), pk=pk, user=request.user
            )
            if session.kind == 'climbing':
                raise ApiValidationError('Climbing sessions do not contain workouts.')
            if request.data.get('operation') == 'classify':
                from .activities import ACTIVITIES

                activity = request.data.get('activity')
                if activity not in ACTIVITIES:
                    raise ApiValidationError('Choose a valid activity.')
                blocks = blocks_for(session)
                for block in blocks:
                    exercise = next(
                        (
                            e
                            for e in block.exercises
                            if e.get('id') == request.data.get('exercise_id')
                        ),
                        None,
                    )
                    if exercise is not None:
                        exercise['activity'] = activity
                        block.save(update_fields=['exercises'])
                        project(session, blocks)
                        return Response(self.get_serializer(session).data)
                raise ApiValidationError('Exercise not found in this session.')
            if session.status == 'completed':
                raise ApiValidationError('Completed sessions cannot be edited.')
            blocks = blocks_for(session)
            operation = request.data.get('operation')
            if operation == 'add':
                workout_id = request.data.get('workout_id')
                if type(workout_id) is not int:
                    raise ApiValidationError('Select a workout.')
                workout = get_object_or_404(Workout, pk=workout_id, user=request.user)
                added = snapshot(session, workout, len(blocks))
                if any(b.day_position is not None for b in blocks):
                    added.day_position = max(b.day_position or 0 for b in blocks) + 1
                    added.save(update_fields=['day_position'])
                blocks.append(added)
            elif operation == 'edit_exercise':
                from .serializers import ExerciseSerializer

                block = next(
                    (b for b in blocks if b.id == request.data.get('id') and not b.dropped), None
                )
                if not block:
                    raise ApiValidationError('Workout is no longer available.')
                exercise_id = request.data.get('exercise_id')
                index = next(
                    (i for i, item in enumerate(block.exercises) if item.get('id') == exercise_id),
                    None,
                )
                if not exercise_id or index is None:
                    raise ApiValidationError('Exercise is no longer available.')
                if index < len(block.results) and block.results[index].get('done'):
                    raise ApiValidationError('This exercise is already complete.')
                edited = ExerciseSerializer(data=request.data.get('exercise'))
                edited.is_valid(raise_exception=True)
                block.exercises[index] = dict(edited.validated_data, id=exercise_id)
                block.save(update_fields=['exercises'])
            elif operation == 'drop':
                block = next((b for b in blocks if b.id == request.data.get('id')), None)
                if block is None:
                    raise ApiValidationError('Workout not found in this session.')
                block.dropped = True
                block.save(update_fields=['dropped'])
            else:
                raise ApiValidationError('Unknown workout operation.')
            project(session, blocks)
            return Response(self.get_serializer(session).data)


class AssessmentViewSet(OwnedViewSet):
    queryset = Assessment.objects.all()
    serializer_class = AssessmentSerializer


from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(['GET', 'PUT'])
def training_goal(request):
    goal = TrainingGoal.objects.filter(user=request.user).first()
    if request.method == 'GET':
        return Response(TrainingGoalSerializer(goal).data if goal else None)
    serializer = TrainingGoalSerializer(goal, data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(user=request.user)
    return Response(serializer.data)


@api_view(['PUT'])
# The client submits a single sequence of typed keys for workouts, climbs and assessments.
def day_order(request):
    from datetime import date
    from django.db import transaction

    try:
        day = date.fromisoformat(request.data.get('date', ''))
    except (TypeError, ValueError):
        raise ApiValidationError('Enter a valid date.')
    items = request.data.get('items')
    if (
        not isinstance(items, list)
        or not all(isinstance(x, str) for x in items)
        or len(set(items)) != len(items)
    ):
        raise ApiValidationError('Include each day activity exactly once.')
    with transaction.atomic():
        records = {
            f'{kind}-{obj.id}': obj
            for kind, model in [('session', Session), ('assessment', Assessment)]
            for obj in model.objects.select_for_update().filter(user=request.user, date=day)
        }
        # Older clients submit grouped session IDs. New clients submit one key
        # per visible workout, plus climbing, assessments and empty sessions.
        from .models import SessionWorkout
        from .session_structure import project

        sessions = [
            obj for obj in records.values() if isinstance(obj, Session) and obj.kind != 'climbing'
        ]
        by_session = {s.id: [] for s in sessions}
        for block in SessionWorkout.objects.select_for_update().filter(
            session_id__in=by_session.keys()
        ):
            if not block.dropped:
                by_session[block.session_id].append(block)
        legacy = set(items) == set(records)
        if not legacy:
            for session_id, blocks in by_session.items():
                if blocks:
                    records.pop(f'session-{session_id}')
                    records.update({f'workout-{block.id}': block for block in blocks})
        if set(items) != set(records):
            raise ApiValidationError('The day changed. Refresh and try again.')
        positions = {key: i for i, key in enumerate(items)}
        for key, obj in records.items():
            if not isinstance(obj, SessionWorkout):
                obj.position = positions[key]
                obj.save(update_fields=['position'])
        for session in sessions:
            blocks = by_session[session.id]
            if not blocks:
                continue
            if legacy:
                SessionWorkout.objects.filter(session=session).update(day_position=None)
                continue
            ordered = sorted(blocks, key=lambda b: positions[f'workout-{b.id}'])
            for index, block in enumerate(ordered):
                block.day_position = positions[f'workout-{block.id}']
                block.position = index
            SessionWorkout.objects.bulk_update(ordered, ['day_position', 'position'])
            session.position = ordered[0].day_position
            session.save(update_fields=['position'])
            if ordered != blocks:
                project(session, ordered)
    return Response({'saved': True})


@api_view(['GET', 'PUT'])
def dashboard_preferences(request):
    from .models import DashboardPreference
    from .serializers import DashboardSettingsSerializer

    if request.method == 'GET':
        preference = DashboardPreference.objects.filter(user=request.user).first()
        return Response(preference.settings if preference else None)
    serializer = DashboardSettingsSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    settings = dict(serializer.data)
    DashboardPreference.objects.update_or_create(user=request.user, defaults={'settings': settings})
    return Response(settings)


def csrf_failure(request, reason=''):
    return JsonResponse(
        {
            'detail': 'Sign-in security check failed. Refresh the page and try again. If this continues, check that the frontend address is trusted by the server.'
        },
        status=403,
    )


@api_view(['POST'])
def analytics(request):
    from .analytics import AnalyticsQuery, aggregate

    query = AnalyticsQuery(data=request.data)
    query.is_valid(raise_exception=True)
    return Response(aggregate(request.user, query.validated_data))


class TrainingCheckInViewSet(viewsets.GenericViewSet):
    @action(detail=False, methods=['get'])
    def weights(self, request):
        rows = self.get_queryset().filter(skipped=False, weight__isnull=False)
        return Response(list(rows.values('recorded_date', 'weight', 'weight_unit')))

    @action(detail=False, methods=['get'], url_path='due')
    def due(self, request):
        from .checkins import CheckInInput, home_checkin_due

        payload = CheckInInput(data={'date': request.query_params.get('date'), 'skipped': True})
        payload.is_valid(raise_exception=True)
        return Response({'due': home_checkin_due(request.user, payload.validated_data['date'])})

    def list(self, request):
        return Response(self.get_serializer(self.get_queryset(), many=True).data)

    def retrieve(self, request, pk=None):
        return Response(self.get_serializer(self.get_object()).data)

    def create(self, request):
        from .checkins import CheckInInput
        from .models import TrainingCheckIn, Cycle

        payload = CheckInInput(data=request.data, context={'request': request})
        payload.is_valid(raise_exception=True)
        data = dict(payload.validated_data)
        date = data.pop('date')
        if data.pop('skipped'):
            raise ApiValidationError('Manual check-ins require answers.')
        cycle = (
            Cycle.objects.filter(user=request.user, start__lte=date, end__gte=date)
            .order_by('-start', 'id')
            .first()
        )
        row = TrainingCheckIn.objects.create(
            user=request.user,
            cycle=cycle,
            session=None,
            source='manual',
            week_start=date,
            scheduled_date=date,
            recorded_date=date,
            **data,
        )
        return Response(self.get_serializer(row).data, status=201)

    from .serializers import TrainingCheckInSerializer

    serializer_class = TrainingCheckInSerializer

    def get_queryset(self):
        from .models import TrainingCheckIn

        return (
            TrainingCheckIn.objects.filter(user=self.request.user)
            .select_related('cycle', 'session')
            .order_by('-recorded_date', '-id')
        )


@api_view(['GET', 'PUT'])
def health_preferences(request):
    from .models import HealthCheckPreference
    from .checkins import HealthFrequencyInput

    if request.method == 'GET':
        row = (
            HealthCheckPreference.objects.filter(user=request.user).first()
            or HealthCheckPreference()
        )
        return Response({'frequency': row.frequency, 'track_creatine': row.track_creatine})
    data = HealthFrequencyInput(data=request.data)
    data.is_valid(raise_exception=True)
    row, _ = HealthCheckPreference.objects.update_or_create(
        user=request.user, defaults=data.validated_data
    )
    return Response({'frequency': row.frequency, 'track_creatine': row.track_creatine})


@api_view(['GET', 'PUT'])
def profile(request):
    from decimal import Decimal
    from .models import UserProfile
    from rest_framework import serializers
    from django.db import transaction

    class Input(serializers.Serializer):
        first_name = serializers.CharField(max_length=150, allow_blank=True)
        last_name = serializers.CharField(max_length=150, allow_blank=True)
        email = serializers.EmailField(allow_blank=True)
        weight = serializers.DecimalField(
            max_digits=6, decimal_places=2, min_value=Decimal('0.01'), allow_null=True
        )
        weight_unit = serializers.ChoiceField(choices=['kg', 'lb'])

    row = UserProfile.objects.filter(user=request.user).first()
    if request.method == 'PUT':
        data = Input(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        with transaction.atomic():
            for field in ['first_name', 'last_name', 'email']:
                setattr(request.user, field, values[field])
            request.user.save(update_fields=['first_name', 'last_name', 'email'])
            row, _ = UserProfile.objects.update_or_create(
                user=request.user,
                defaults={field: values[field] for field in ['weight', 'weight_unit']},
            )
    return Response(
        {
            'username': request.user.username,
            'first_name': request.user.first_name,
            'last_name': request.user.last_name,
            'email': request.user.email,
            'weight': str(row.weight) if row and row.weight is not None else None,
            'weight_unit': row.weight_unit if row else 'kg',
        }
    )
