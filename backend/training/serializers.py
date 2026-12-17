from .activities import ACTIVITIES
from .analytics import climbing_selection, ChartDimensions
from .route_tags import ROUTE_TAGS
from rest_framework import serializers
from .models import Cycle, LibraryExercise, Workout, Session, Assessment, TrainingGoal


class ExerciseConfigSerializer(serializers.Serializer):
    weight = serializers.FloatField(
        min_value=-99999, max_value=99999, allow_null=True, required=False
    )
    unit = serializers.ChoiceField(choices=['kg', 'lb'], required=False)
    sets = serializers.IntegerField(min_value=1, max_value=99999, allow_null=True, required=False)
    reps = serializers.IntegerField(min_value=1, max_value=99999, allow_null=True, required=False)
    hold_seconds = serializers.FloatField(
        min_value=0.1, max_value=99999, allow_null=True, required=False
    )
    rest_seconds = serializers.FloatField(
        min_value=0, max_value=99999, allow_null=True, required=False
    )
    notes = serializers.CharField(max_length=1000, allow_blank=True, required=False)


class ExercisePrescriptionSerializer(serializers.Serializer):
    sets = serializers.CharField(max_length=80, allow_blank=True, required=False)
    reps = serializers.CharField(max_length=80, allow_blank=True, required=False)
    rounds = serializers.CharField(max_length=80, allow_blank=True, required=False)
    hold_seconds = serializers.CharField(max_length=80, allow_blank=True, required=False)
    rest_seconds = serializers.CharField(max_length=80, allow_blank=True, required=False)
    set_rest_seconds = serializers.CharField(max_length=80, allow_blank=True, required=False)
    duration_minutes = serializers.CharField(max_length=80, allow_blank=True, required=False)
    weight = serializers.CharField(max_length=80, allow_blank=True, required=False)
    intensity = serializers.CharField(max_length=80, allow_blank=True, required=False)
    unit = serializers.ChoiceField(choices=['kg', 'lb'], required=False)
    notes = serializers.CharField(max_length=1000, allow_blank=True, required=False)


BUILTIN_SCOPES = {
    '4x4': ('4x4', 'bouldering'),
    'doubles': ('Doubles', 'rope'),
    'limit': ('Limit bouldering', 'bouldering'),
    'perfect-repeat': ('Perfect repeats', 'bouldering'),
    'interval': ('Bouldering intervals', 'bouldering'),
    'lead-volume': ('Lead volume', 'rope'),
    'rope-warmup': ('Basic Rope Warmup', 'rope'),
    'boulder-warmup': ('Basic Bouldering Warmup', 'bouldering'),
    'wall-crawl': ('Wall Crawl', None),
}


class ScopeParameters(serializers.Serializer):
    grade_from = serializers.CharField(max_length=8, required=False)
    grade_to = serializers.CharField(max_length=8, required=False)
    rounds = serializers.IntegerField(min_value=1, max_value=999, required=False)
    round_seconds = serializers.IntegerField(min_value=1, max_value=86400, required=False)
    target_grade = serializers.RegexField(r'^V(B|[0-9]|1[0-7])$', required=False)
    time_duration_at_limit = serializers.IntegerField(min_value=1, max_value=1440, required=False)
    rest_between_limit_attempts = serializers.IntegerField(
        min_value=0, max_value=86400, required=False
    )
    climbs = serializers.IntegerField(min_value=1, max_value=999, required=False)
    attempts = serializers.IntegerField(min_value=1, max_value=999, required=False)
    rest = serializers.IntegerField(min_value=0, max_value=86400, required=False)
    intensity = serializers.CharField(max_length=80, required=False)
    notes = serializers.CharField(max_length=1000, required=False)


class ExerciseSerializer(serializers.Serializer):
    scoped = serializers.BooleanField(required=False)
    scope_params = ScopeParameters(required=False)
    activity = serializers.ChoiceField(choices=ACTIVITIES, required=False)
    config = ExerciseConfigSerializer(required=False)
    prescription = ExercisePrescriptionSerializer(required=False)
    name = serializers.CharField(max_length=120)
    target = serializers.CharField(max_length=2500)

    def validate(self, attrs):
        if attrs.get('scoped') and attrs.get('activity') not in ('bouldering', 'route_climbing'):
            raise serializers.ValidationError('Select a climbing activity for a scope.')
        if attrs.get('scope_params') and not attrs.get('scoped'):
            raise serializers.ValidationError('Open climbing has no scope parameters.')
        return attrs


class LibraryExerciseSerializer(serializers.ModelSerializer):
    creator = serializers.CharField(source='user.username', read_only=True)
    exercise = ExerciseSerializer()

    class Meta:
        model = LibraryExercise
        fields = ['id', 'creator', 'exercise', 'is_shared']

    def validate_exercise(self, value):
        # PATCH replaces the JSON object, so validate it as a complete exercise.
        if self.partial:
            complete = ExerciseSerializer(data=value)
            complete.is_valid(raise_exception=True)
        return value


class ResultSerializer(serializers.Serializer):
    done = serializers.BooleanField()
    actual = serializers.CharField(max_length=200, allow_blank=True)


class CycleSerializer(serializers.ModelSerializer):
    color = serializers.RegexField(regex=r'^#[0-9a-fA-F]{6}$', required=False)

    class Meta:
        model = Cycle
        exclude = ['user']

    def validate(self, attrs):
        if attrs.get('end', getattr(self.instance, 'end', None)) < attrs.get(
            'start', getattr(self.instance, 'start', None)
        ):
            raise serializers.ValidationError('End date must follow start date.')
        return attrs


class WorkoutSerializer(serializers.ModelSerializer):
    creator = serializers.CharField(source='user.username', read_only=True)
    exercises = ExerciseSerializer(many=True, allow_empty=False)
    minutes = serializers.IntegerField(min_value=1, max_value=1440)

    class Meta:
        model = Workout
        exclude = ['user']


class CompletionStamp(serializers.Serializer):
    at = serializers.IntegerField(min_value=0)
    elapsed = serializers.IntegerField(min_value=0)

    def validate(self, attrs):
        if not {'at', 'elapsed'} <= attrs.keys():
            raise serializers.ValidationError(
                'A checkmark requires both time and elapsed duration.'
            )
        return attrs


class WorkoutTimerSerializer(serializers.Serializer):
    checks = serializers.DictField(child=CompletionStamp(), required=False)
    exercise_ms = serializers.DictField(child=serializers.IntegerField(min_value=0), required=False)
    exercise_id = serializers.CharField(max_length=100, allow_null=True, required=False)
    exercise_anchor_ms = serializers.IntegerField(min_value=0, required=False)

    elapsed_ms = serializers.IntegerField(min_value=0, required=False, default=0)
    started_at = serializers.IntegerField(
        min_value=0, allow_null=True, required=False, default=None
    )
    stopped_at = serializers.IntegerField(
        min_value=0, allow_null=True, required=False, default=None
    )
    running_since = serializers.IntegerField(
        min_value=0, allow_null=True, required=False, default=None
    )
    updated_at = serializers.IntegerField(min_value=0, required=False, default=0)

    def validate(self, attrs):
        if not {'started_at', 'stopped_at', 'running_since'} <= attrs.keys():
            raise serializers.ValidationError('Include all timer timestamps.')
        start, stop, running = attrs['started_at'], attrs['stopped_at'], attrs['running_since']
        if (stop is not None or running is not None) and start is None:
            raise serializers.ValidationError('Timer start is required.')
        if start is not None and (
            (stop is not None and stop < start) or (running is not None and running < start)
        ):
            raise serializers.ValidationError('Timer end must follow start.')
        if stop is not None and running is not None:
            raise serializers.ValidationError('Timer cannot be paused and running.')
        return attrs


class ClimbSerializer(serializers.Serializer):
    tags = serializers.ListField(
        child=serializers.ChoiceField(choices=ROUTE_TAGS),
        required=False,
        max_length=len(ROUTE_TAGS),
    )

    def validate_tags(self, value):
        return list(dict.fromkeys(value))

    name = serializers.CharField(max_length=120, allow_blank=True, required=False, default='')
    grade = serializers.CharField(max_length=30)
    grade_system = serializers.ChoiceField(
        choices=['v', 'font', 'yds', 'french', 'uiaa', 'british', 'australian', 'other']
    )
    attempts = serializers.IntegerField(min_value=1, max_value=999, default=1)
    quantity = serializers.IntegerField(min_value=1, max_value=999, default=1)
    outcome = serializers.ChoiceField(
        choices=['attempted', 'sent', 'flash', 'onsight', 'redpoint'], default='redpoint'
    )


def validate_schedule_date(serializer, attrs):
    day = attrs.get('date')
    if not day or (serializer.instance and serializer.instance.date == day):
        return  # Existing activities can still be finished or corrected.
    user = serializer.context['request'].user
    states = set(Session.objects.filter(user=user, date=day).values_list('status', flat=True))
    if not states:
        states = set(
            Assessment.objects.filter(user=user, date=day).values_list('status', flat=True)
        )
    if states == {'completed'}:
        raise serializers.ValidationError(
            'This day is complete. Choose another date to schedule an activity.'
        )


class SessionSerializer(serializers.ModelSerializer):
    scope_params = ScopeParameters(required=False)
    start_now = serializers.BooleanField(write_only=True, required=False)
    climbs = ClimbSerializer(many=True, required=False, max_length=200)
    check_in = serializers.SerializerMethodField()

    def get_check_in(self, instance):
        row = instance.checkins.filter(skipped=False).order_by('-created_at').first()
        return (
            {
                'date': row.recorded_date,
                'recovery': row.recovery,
                'new_injury': row.new_injury,
                'injury_notes': row.injury_notes,
                'sore_areas': row.sore_areas,
            }
            if row
            else None
        )

    name = serializers.CharField(max_length=120, required=False)
    delete_exercise = serializers.IntegerField(min_value=0, write_only=True, required=False)

    def validate_delete_exercise(self, value):
        if not self.instance or value >= len(self.instance.exercises):
            raise serializers.ValidationError('Exercise no longer exists. Refresh and try again.')
        if self.instance.status == 'completed':
            raise serializers.ValidationError('Completed sessions cannot be edited.')
        return value

    exercise_order = serializers.ListField(
        child=serializers.IntegerField(min_value=0), write_only=True, required=False
    )

    def validate_exercise_order(self, value):
        if not self.instance or sorted(value) != list(range(len(self.instance.exercises))):
            raise serializers.ValidationError('Include each exercise exactly once.')
        if self.instance.status == 'completed':
            raise serializers.ValidationError('Completed workouts cannot be reordered.')
        return value

    def to_representation(self, instance):
        from .session_structure import blocks_for

        data = super().to_representation(instance)
        if instance.climbing_location == 'indoor' and instance.name in (
            'Indoor bouldering',
            'Indoor rope climbing',
            'Indoor rope',
        ):
            data['name'] = instance.name.replace('Indoor ', 'Gym ', 1)
        blocks = blocks_for(instance)
        data['workouts'] = [
            {
                'id': b.id,
                'day_position': b.day_position,
                'name': b.name,
                'category': b.category,
                'minutes': b.minutes,
                'dropped': b.dropped,
                'exercises': b.exercises,
                'results': b.results,
            }
            for b in blocks
        ]
        data['exercises'] = [
            {**e, 'workout_id': b.id, 'workout_name': b.name}
            for b in blocks
            if not b.dropped
            for e in b.exercises
        ]
        return data

    def update(self, instance, validated_data):
        if instance.kind == 'climbing':
            return super().update(instance, validated_data)
        from django.db import transaction
        from .session_structure import blocks_for, project

        with transaction.atomic():
            instance = Session.objects.select_for_update().get(pk=instance.pk)
            blocks = blocks_for(instance)
            live = [b for b in blocks if not b.dropped]
            # API results are flat. Preserve the owning block and local index when applying edits.
            entries = [(b, i) for b in live for i in range(len(b.exercises))]
            deleted = validated_data.pop('delete_exercise', None)
            order = validated_data.pop('exercise_order', None)
            if deleted is not None and order is not None:
                raise serializers.ValidationError('Delete and reorder separately.')
            incoming = validated_data.get('results', instance.results)
            if order is not None and 'results' in validated_data:
                raise serializers.ValidationError('Save results separately from reordering.')
            if deleted is not None and deleted >= len(entries):
                raise serializers.ValidationError('Session changed. Refresh and try again.')
            if order is not None:
                if sorted(order) != list(range(len(entries))) or [
                    entries[i][0].id for i in order
                ] != [b.id for b, _ in entries]:
                    raise serializers.ValidationError('Reorder exercises within their workout.')
            for b in live:
                b.results = [
                    incoming[j] if j < len(incoming) else {'done': False, 'actual': ''}
                    for j, (owner, _) in enumerate(entries)
                    if owner.id == b.id
                ]
            if deleted is not None:
                block, index = entries[deleted]
                block.exercises.pop(index)
                block.results.pop(index)
            if order is not None:
                for b in live:
                    indices = [entries[i][1] for i in order if entries[i][0].id == b.id]
                    b.exercises = [b.exercises[i] for i in indices]
                    b.results = [b.results[i] for i in indices]
            for b in live:
                b.save(update_fields=['exercises', 'results'])
            validated_data.pop('results', None)
            instance = super().update(instance, validated_data)
            project(instance, blocks)
            return instance

    timer = WorkoutTimerSerializer(required=False)
    exercises = ExerciseSerializer(many=True, read_only=True)
    results = ResultSerializer(many=True, required=False)
    effort = serializers.IntegerField(min_value=1, max_value=10, allow_null=True, required=False)
    minutes = serializers.IntegerField(min_value=1, max_value=1440, required=False)
    actual_minutes = serializers.IntegerField(
        min_value=1, max_value=1440, allow_null=True, required=False
    )

    class Meta:
        model = Session
        exclude = ['user']
        read_only_fields = ['category', 'exercises', 'unplanned', 'scope_name']

    def validate_cycle(self, value):
        if value and value.user_id != self.context['request'].user.id:
            raise serializers.ValidationError('Invalid cycle.')
        return value

    def validate(self, attrs):
        kind = attrs.get('kind', getattr(self.instance, 'kind', 'training'))
        if 'start_now' in attrs and self.instance:
            raise serializers.ValidationError('Start now is only available for new sessions.')
        if not attrs.get('start_now'):
            validate_schedule_date(self, attrs)
        if kind != 'climbing':
            attrs.pop('minutes', None)  # Training duration is derived from workout snapshots.
        if self.instance and kind != self.instance.kind:
            raise serializers.ValidationError('Session type cannot be changed.')
        location = attrs.get('climbing_location', getattr(self.instance, 'climbing_location', ''))
        board = attrs.get('board_type', getattr(self.instance, 'board_type', ''))
        if bool(board) != (location == 'board'):
            raise serializers.ValidationError('Choose a board only for board climbing.')
        climbing_type = attrs.get('climbing_type', getattr(self.instance, 'climbing_type', ''))
        scope = attrs.get('climbing_scope', getattr(self.instance, 'climbing_scope', ''))
        previous = attrs.get('load_previous', getattr(self.instance, 'load_previous', False))
        if kind != 'climbing' and (scope or previous):
            raise serializers.ValidationError('Scopes require a climbing session.')
        if not scope and attrs.get('scope_params'):
            raise serializers.ValidationError('Open climbing has no scope parameters.')
        limit_fields = {'time_duration_at_limit', 'target_grade', 'rest_between_limit_attempts'}
        keys = set(attrs.get('scope_params', {}))
        if (scope == 'limit' and keys - limit_fields) or (scope != 'limit' and keys & limit_fields):
            raise serializers.ValidationError('Parameters do not match the selected scope.')
        if self.instance and self.instance.status != 'planned':
            for key in (
                'climbing_scope',
                'climbing_type',
                'climbing_location',
                'board_type',
                'scope_params',
            ):
                if key in attrs and attrs[key] != getattr(self.instance, key):
                    raise serializers.ValidationError(
                        'Climbing setup is fixed once the session starts.'
                    )
        changed = scope != getattr(self.instance, 'climbing_scope', '')
        if changed:
            attrs['scope_name'] = ''
            attrs.setdefault('scope_params', {})
        if scope:
            if changed:
                if scope in BUILTIN_SCOPES:
                    attrs['scope_name'], activity = BUILTIN_SCOPES[scope]
                    if activity is None:
                        activity = (
                            'rope' if climbing_type in ('rope', 'sport', 'trad') else 'bouldering'
                        )
                else:
                    import re

                    match = re.fullmatch(r'custom:([1-9][0-9]{0,17})', scope)
                    record = (
                        match
                        and LibraryExercise.objects.filter(
                            pk=match[1], user=self.context['request'].user
                        ).first()
                    )
                    if not record or not record.exercise.get('scoped'):
                        raise serializers.ValidationError('Select a saved climbing scope.')
                    attrs['scope_name'] = record.exercise['name']
                    activity = (
                        'rope' if record.exercise['activity'] == 'route_climbing' else 'bouldering'
                    )
                    if 'scope_params' not in self.initial_data:
                        attrs['scope_params'] = record.exercise.get('scope_params', {})
            else:
                activity = 'bouldering' if self.instance.climbing_type == 'bouldering' else 'rope'
            if not climbing_type:
                climbing_type = attrs['climbing_type'] = activity
            if scope == 'wall-crawl':
                activity = 'bouldering' if climbing_type == 'bouldering' else 'rope'
            if (climbing_type == 'bouldering') != (activity == 'bouldering'):
                raise serializers.ValidationError('Choose a compatible climbing scope.')
            params = attrs.get('scope_params', getattr(self.instance, 'scope_params', {}))
            if 'grade_from' in params or 'grade_to' in params:
                grades = (
                    ['VB'] + [f'V{i}' for i in range(18)]
                    if activity == 'bouldering'
                    else [f'5.{i}' for i in range(6, 10)]
                    + [f'5.{i}{letter}' for i in range(10, 15) for letter in 'abcd']
                )
                low, high = params.get('grade_from', grades[0]), params.get('grade_to', grades[-1])
                if (
                    low not in grades
                    or high not in grades
                    or grades.index(low) > grades.index(high)
                ):
                    raise serializers.ValidationError(
                        'Choose a valid grade range for this activity.'
                    )
            if changed or 'scope_params' in attrs or 'minutes' in attrs:
                if scope == 'limit':
                    params.setdefault('time_duration_at_limit', 45)
                    attrs['minutes'] = params['time_duration_at_limit']
                if scope == 'wall-crawl':
                    rounds = params.setdefault('rounds', 2)
                    seconds = params.setdefault('round_seconds', 50)
                    total = rounds * seconds + (rounds - 1) * params.get('rest', 0)
                    if total > 86400:
                        raise serializers.ValidationError('Wall Crawl must fit within 24 hours.')
                    attrs['minutes'] = (total + 59) // 60
        climbs = attrs.get('climbs', getattr(self.instance, 'climbs', []))
        if kind == 'climbing':
            status = attrs.get('status', getattr(self.instance, 'status', 'planned'))
            deferred = (
                not location and status == 'planned' and not attrs.get('start_now') and not climbs
            )
            if deferred and climbing_type not in ('bouldering', 'rope'):
                raise serializers.ValidationError(
                    'Choose a location before specifying a route type.'
                )
            if not deferred and climbing_type not in {
                'indoor': ['bouldering', 'rope'],
                'outdoor': ['bouldering', 'sport', 'trad'],
                'board': ['bouldering'],
            }.get(location, []):
                raise serializers.ValidationError('Choose a valid climbing location and type.')
            if any(key in attrs for key in ['delete_exercise', 'exercise_order']) or attrs.get(
                'results'
            ):
                raise serializers.ValidationError(
                    'Climbing sessions do not contain workout exercises.'
                )
            if 'climbs' in attrs:
                import re

                expected_system = 'v' if climbing_type == 'bouldering' else 'yds'
                grade_pattern = (
                    r'V(B|[0-9]{1,2})([+-])?'
                    if climbing_type == 'bouldering'
                    else r'5\.([6-9]|1[0-4][a-d])'
                )
                for row in climbs:
                    if row['grade_system'] != expected_system or not re.fullmatch(
                        grade_pattern, row['grade']
                    ):
                        raise serializers.ValidationError(
                            'Use V grades for bouldering or YDS grades from 5.6 to 5.14d for routes.'
                        )
            systems = (
                ['v', 'font', 'other']
                if climbing_type == 'bouldering'
                else ['yds', 'french', 'uiaa', 'british', 'australian', 'other']
            )
            if any(row['grade_system'] not in systems for row in climbs):
                raise serializers.ValidationError(
                    'Grading system does not match the climbing type.'
                )
        elif location or climbing_type or climbs:
            raise serializers.ValidationError('Climbing details require a climbing session.')
        if self.instance:
            results = attrs.get('results', self.instance.results)
            if results and len(results) != len(self.instance.exercises):
                raise serializers.ValidationError('Results must match the workout exercises.')
            if attrs.get('status', self.instance.status) == 'completed':
                timer = attrs.get('timer', self.instance.timer)
                if (
                    kind == 'climbing'
                    and self.instance.status == 'completed'
                    and attrs.get('actual_minutes')
                    and attrs['actual_minutes'] != self.instance.actual_minutes
                    and timer.get('started_at') is not None
                ):
                    # Analytics reads the timer. Preserve sub-minute precision on unrelated edits.
                    attrs['timer'] = {**timer, 'elapsed_ms': attrs['actual_minutes'] * 60000}
                if timer.get('running_since') is not None:
                    raise serializers.ValidationError(
                        {'timer': 'Stop the timer before completing.'}
                    )
                if kind == 'training' and 'timer' in attrs:
                    total = (
                        timer.get('elapsed_ms')
                        or (attrs.get('actual_minutes', self.instance.actual_minutes) or 0) * 60000
                    )
                    if total > 86400000 or sum(timer.get('exercise_ms', {}).values()) > total:
                        raise serializers.ValidationError(
                            {
                                'timer': 'Exercise times must fit within the session duration (max 24 hours).'
                            }
                        )
                if len(results) != len(self.instance.exercises) or not all(
                    r['done'] for r in results
                ):
                    raise serializers.ValidationError(
                        'Finish each exercise before completing the workout.'
                    )
                if not attrs.get('actual_minutes', self.instance.actual_minutes) or not attrs.get(
                    'effort', self.instance.effort
                ):
                    raise serializers.ValidationError(
                        'Record duration and effort before completing.'
                    )
        return attrs


class AssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assessment
        exclude = ['user']

    def validate_cycle(self, value):
        if value and value.user_id != self.context['request'].user.id:
            raise serializers.ValidationError('Invalid cycle.')
        return value

    def validate(self, attrs):
        validate_schedule_date(self, attrs)

        def value(key):
            return attrs.get(key, getattr(self.instance, key, None))

        required_dimensions = (
            ['edge_mm'] if value('measurement') == 'peak_force' else ['edge_mm', 'duration_seconds']
        )
        for key in required_dimensions:
            if value(key) is None or value(key) <= 0:
                raise serializers.ValidationError({key: 'Must be greater than zero.'})
        if value('bodyweight') is not None and value('bodyweight') <= 0:
            raise serializers.ValidationError({'bodyweight': 'Must be greater than zero.'})
        if (
            value('measurement') in ['peak_force', 'ten_second']
            and value('protocol') != 'force_sensor'
        ):
            raise serializers.ValidationError(
                {'protocol': 'Force assessments require the force sensor protocol.'}
            )
        if value('measurement') == 'ten_second' and value('duration_seconds') != 10:
            raise serializers.ValidationError(
                {'duration_seconds': 'A 10-second average must have a duration of 10 seconds.'}
            )
        if value('measurement') == 'peak_force':
            attrs['duration_seconds'] = None
        paired = value('hand') == 'separate'
        fields = ['left_load', 'right_load'] if paired else ['load']
        completed = (
            attrs.get('status', getattr(self.instance, 'status', 'completed')) == 'completed'
        )
        for key in fields:
            result = value(key)
            if completed and result is None:
                raise serializers.ValidationError(
                    {key: 'Record a result before completing the assessment.'}
                )
            if result is not None and value('protocol') != 'weighted_hang' and result < 0:
                raise serializers.ValidationError({key: 'Must not be negative for this protocol.'})
            if (
                result is not None
                and value('protocol') == 'weighted_hang'
                and result < 0
                and (value('bodyweight') is None or value('bodyweight') + result <= 0)
            ):
                raise serializers.ValidationError(
                    {key: 'For assisted hangs, enter bodyweight greater than assistance.'}
                )
        for key in ['load'] if paired else ['left_load', 'right_load']:
            attrs[key] = None
        return attrs


class GoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrainingGoal
        fields = ['id', 'name', 'date', 'performance_start', 'performance_end']

    def validate(self, attrs):
        date = attrs.get('date', getattr(self.instance, 'date', None))
        end = attrs.get('performance_end', getattr(self.instance, 'performance_end', None))
        if end is None and attrs.get('performance_start'):
            raise serializers.ValidationError('Provide a performance period end date.')
        if end and end < date:
            raise serializers.ValidationError(
                'The performance period cannot end before the goal date.'
            )
        attrs['performance_start'] = date if end else None
        return attrs


class TrainingGoalSerializer(GoalSerializer):
    class Meta:
        model = TrainingGoal
        fields = ['name', 'date']


class AnalyticsChartSerializer(ChartDimensions):
    measurement = serializers.ChoiceField(choices=['peak_force', 'ten_second'], required=False)
    hand_display = serializers.ChoiceField(
        choices=['separate', 'combined', 'left', 'right'], required=False
    )
    strength_mode = serializers.ChoiceField(choices=['force', 'relative'], required=False)
    grip = serializers.CharField(max_length=80, allow_blank=True, required=False)
    edge_mm = serializers.FloatField(min_value=0.1, required=False)
    unit = serializers.ChoiceField(choices=['kg', 'lb'], required=False)

    id = serializers.CharField(max_length=100)
    title = serializers.CharField(max_length=120)
    metric = serializers.ChoiceField(
        choices=['time', 'count', 'sessions', 'rpe', 'finger_strength']
    )
    type = serializers.ChoiceField(choices=['bar', 'pie', 'line'])


class WidgetPeriodSerializer(serializers.Serializer):
    period = serializers.ChoiceField(
        choices=['week', 'lastweek', 'month', 'year', '28days', 'all', 'custom']
    )
    start = serializers.DateField(allow_null=True)
    end = serializers.DateField(allow_null=True)

    def validate(self, attrs):
        if attrs['period'] == 'custom' and (
            not attrs['start'] or not attrs['end'] or attrs['start'] > attrs['end']
        ):
            raise serializers.ValidationError('Choose a start date on or before the end date.')
        return attrs


class DashboardSettingsSerializer(serializers.Serializer):
    prActivities = climbing_selection()
    prFields = serializers.ListField(
        child=serializers.ChoiceField(choices=['send', 'flash', 'onsight']),
        allow_empty=False,
        max_length=3,
        required=False,
    )
    widgetPeriods = serializers.DictField(child=WidgetPeriodSerializer(), required=False)
    layout = serializers.ListField(
        child=serializers.CharField(max_length=120), max_length=21, required=False
    )
    widths = serializers.DictField(
        child=serializers.ChoiceField(choices=['third', 'half', 'full']), required=False
    )

    charts = AnalyticsChartSerializer(many=True, required=False, max_length=12)
    period = serializers.ChoiceField(
        choices=['week', 'lastweek', 'month', 'year', '28days', 'all', 'custom']
    )
    start = serializers.DateField(allow_null=True)
    end = serializers.DateField(allow_null=True)
    order = serializers.ListField(
        child=serializers.ChoiceField(
            choices=[
                'next',
                'upcoming',
                'progress',
                'summary',
                'sessions',
                'time',
                'rpe',
                'goal',
                'prs',
                'history',
            ]
        )
    )
    visible = serializers.ListField(
        child=serializers.ChoiceField(
            choices=[
                'next',
                'upcoming',
                'progress',
                'summary',
                'sessions',
                'time',
                'rpe',
                'goal',
                'prs',
                'history',
            ]
        )
    )

    def validate(self, attrs):
        keys = {'next', 'upcoming', 'progress', 'summary', 'goal', 'prs', 'history'}
        current = (keys - {'summary'}) | {'sessions', 'time', 'rpe'}
        if len(attrs['order']) != len(set(attrs['order'])) or set(attrs['order']) not in [
            keys,
            current,
        ]:
            raise serializers.ValidationError('Include each section exactly once in the order.')
        if len(attrs['visible']) != len(set(attrs['visible'])):
            raise serializers.ValidationError('Duplicate visible section.')
        if attrs['period'] == 'custom' and (
            not attrs['start'] or not attrs['end'] or attrs['start'] > attrs['end']
        ):
            raise serializers.ValidationError('Choose a start date on or before the end date.')
        return attrs


class TrainingCheckInSerializer(serializers.ModelSerializer):
    cycle_name = serializers.CharField(
        source='cycle.name', read_only=True, default='No training cycle'
    )
    session_name = serializers.CharField(
        source='session.name', read_only=True, default='Manual check-in'
    )

    class Meta:
        from .models import TrainingCheckIn

        model = TrainingCheckIn
        exclude = ['user']
