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
from .models import Cycle, Workout, Session, Assessment, TrainingGoal
from .serializers import CycleSerializer, WorkoutSerializer, SessionSerializer, AssessmentSerializer, TrainingGoalSerializer

@require_http_methods(['GET','POST','DELETE'])
@never_cache
def auth(request):
    if request.method == 'GET':
        return JsonResponse({'csrf':get_token(request),'user':request.user.username if request.user.is_authenticated else None,'signup_code_required':bool(settings.SIGNUP_CODE) or not settings.DEBUG})
    if request.method == 'DELETE':
        logout(request)
        return JsonResponse({'user':None,'csrf':get_token(request)})
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError('Expected a JSON object.')
        username, password = data.get('username',''), data.get('password','')
        if not isinstance(username,str) or not isinstance(password,str) or not username.strip() or len(username)>150:
            raise ValueError('Enter a valid username and password.')
        if data.get('register'):
            supplied_code = data.get('signup_code', '')
            if (settings.SIGNUP_CODE or not settings.DEBUG) and (not settings.SIGNUP_CODE or not isinstance(supplied_code, str) or not constant_time_compare(supplied_code, settings.SIGNUP_CODE)):
                return JsonResponse({'detail':'A valid signup code is required.'}, status=403)
            validate_password(password, User(username=username))
            User.objects.create_user(username=username, password=password)
        user = authenticate(request, username=username, password=password)
        if not user:
            return JsonResponse({'detail':'Incorrect username or password.'},status=400)
        login(request,user)
        return JsonResponse({'user':user.username,'csrf':get_token(request)})
    except (ValueError, ValidationError, IntegrityError) as exc:
        message = 'That username is already taken.' if isinstance(exc,IntegrityError) else '; '.join(getattr(exc,'messages',[str(exc)]))
        return JsonResponse({'detail':message},status=400)

def health(request):
    return JsonResponse({'status':'ok'})

class OwnedViewSet(viewsets.ModelViewSet):
    def get_queryset(self):
        return self.queryset.filter(user=self.request.user).order_by('id')
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class CycleViewSet(OwnedViewSet):
    queryset = Cycle.objects.all()
    serializer_class = CycleSerializer

class WorkoutViewSet(OwnedViewSet):
    queryset = Workout.objects.all()
    serializer_class = WorkoutSerializer

class SessionViewSet(OwnedViewSet):
    queryset = Session.objects.all()
    serializer_class = SessionSerializer
    def perform_create(self, serializer):
        workout_id = self.request.data.get('workout_id')
        if not isinstance(workout_id,int):
            raise ApiValidationError('Select a workout.')
        workout = get_object_or_404(Workout,pk=workout_id,user=self.request.user)
        from django.db import transaction
        from .session_structure import snapshot, project
        with transaction.atomic():
            session = serializer.save(user=self.request.user,name=workout.name,category=workout.category,minutes=workout.minutes,exercises=workout.exercises,results=[],status='planned',actual_minutes=None,effort=None)
            block = snapshot(session, workout)
            project(session, [block])

    @action(detail=True, methods=['post'], url_path='workouts')
    def edit_workouts(self, request, pk=None):
        from django.db import transaction
        from .session_structure import blocks_for, snapshot, project
        with transaction.atomic():
            session = get_object_or_404(Session.objects.select_for_update(), pk=pk, user=request.user)
            if request.data.get('operation') == 'classify':
                from .activities import ACTIVITIES
                activity = request.data.get('activity')
                if activity not in ACTIVITIES:
                    raise ApiValidationError('Choose a valid activity.')
                blocks = blocks_for(session)
                for block in blocks:
                    exercise = next((e for e in block.exercises if e.get('id') == request.data.get('exercise_id')), None)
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
                blocks.append(snapshot(session, workout, len(blocks)))
            elif operation == 'drop':
                block = next((b for b in blocks if b.id == request.data.get('id')), None)
                if block is None:
                    raise ApiValidationError('Workout not found in this session.')
                block.dropped = True
                block.save(update_fields=['dropped'])
            else:
                raise ApiValidationError('Choose add or drop.')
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
def day_order(request):
    from datetime import date
    from django.db import transaction
    try:
        day = date.fromisoformat(request.data.get('date', ''))
    except (TypeError, ValueError):
        raise ApiValidationError('Enter a valid date.')
    items = request.data.get('items')
    if not isinstance(items, list) or not all(isinstance(x, str) for x in items) or len(set(items)) != len(items):
        raise ApiValidationError('Include each day activity exactly once.')
    with transaction.atomic():
        records = {f'{kind}-{obj.id}': obj for kind, model in [('session', Session), ('assessment', Assessment)] for obj in model.objects.select_for_update().filter(user=request.user, date=day)}
        if set(items) != set(records):
            raise ApiValidationError('The day changed. Refresh and try again.')
        for position, key in enumerate(items):
            obj = records[key]
            obj.position = position
            obj.save(update_fields=['position'])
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
    DashboardPreference.objects.update_or_create(user=request.user, defaults={'settings':settings})
    return Response(settings)

def csrf_failure(request, reason=''):
    return JsonResponse({'detail':'Sign-in security check failed. Refresh the page and try again. If this continues, check that the frontend address is trusted by the server.'}, status=403)

@api_view(['POST'])
def analytics(request):
    from .analytics import AnalyticsQuery, aggregate
    query = AnalyticsQuery(data=request.data)
    query.is_valid(raise_exception=True)
    return Response(aggregate(request.user, query.validated_data))
