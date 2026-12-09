from rest_framework import serializers
from .models import Cycle, Workout, Session, Assessment, TrainingGoal

class ExerciseConfigSerializer(serializers.Serializer):
    weight = serializers.FloatField(min_value=-99999,max_value=99999,allow_null=True,required=False)
    unit = serializers.ChoiceField(choices=['kg','lb'],required=False)
    sets = serializers.IntegerField(min_value=1,max_value=99999,allow_null=True,required=False)
    reps = serializers.IntegerField(min_value=1,max_value=99999,allow_null=True,required=False)
    hold_seconds = serializers.FloatField(min_value=0.1,max_value=99999,allow_null=True,required=False)
    rest_seconds = serializers.FloatField(min_value=0,max_value=99999,allow_null=True,required=False)
    notes = serializers.CharField(max_length=1000,allow_blank=True,required=False)

class ExerciseSerializer(serializers.Serializer):
    config = ExerciseConfigSerializer(required=False)
    name = serializers.CharField(max_length=120)
    target = serializers.CharField(max_length=200)

class ResultSerializer(serializers.Serializer):
    done = serializers.BooleanField()
    actual = serializers.CharField(max_length=200, allow_blank=True)

class CycleSerializer(serializers.ModelSerializer):
    color = serializers.RegexField(regex=r"^#[0-9a-fA-F]{6}$", required=False)
    class Meta:
        model = Cycle
        exclude = ['user']
    def validate(self, attrs):
        if attrs.get('end', getattr(self.instance,'end',None)) < attrs.get('start', getattr(self.instance,'start',None)):
            raise serializers.ValidationError('End date must follow start date.')
        return attrs

class WorkoutSerializer(serializers.ModelSerializer):
    exercises = ExerciseSerializer(many=True, allow_empty=False)
    minutes = serializers.IntegerField(min_value=1,max_value=1440)
    class Meta:
        model = Workout
        exclude = ['user']

class WorkoutTimerSerializer(serializers.Serializer):
    elapsed_ms = serializers.IntegerField(min_value=0,required=False,default=0)
    started_at = serializers.IntegerField(min_value=0,allow_null=True,required=False,default=None)
    stopped_at = serializers.IntegerField(min_value=0,allow_null=True,required=False,default=None)
    running_since = serializers.IntegerField(min_value=0,allow_null=True,required=False,default=None)
    updated_at = serializers.IntegerField(min_value=0,required=False,default=0)
    def validate(self, attrs):
        start, stop, running = attrs['started_at'], attrs['stopped_at'], attrs['running_since']
        if (stop is not None or running is not None) and start is None:
            raise serializers.ValidationError('Timer start is required.')
        if start is not None and ((stop is not None and stop < start) or (running is not None and running < start)):
            raise serializers.ValidationError('Timer end must follow start.')
        if stop is not None and running is not None:
            raise serializers.ValidationError('Timer cannot be paused and running.')
        return attrs

class SessionSerializer(serializers.ModelSerializer):
    exercise_order = serializers.ListField(child=serializers.IntegerField(min_value=0), write_only=True, required=False)
    def validate_exercise_order(self, value):
        if not self.instance or sorted(value) != list(range(len(self.instance.exercises))):
            raise serializers.ValidationError('Include each exercise exactly once.')
        if self.instance.status == 'completed':
            raise serializers.ValidationError('Completed workouts cannot be reordered.')
        return value
    def update(self, instance, validated_data):
        order = validated_data.pop('exercise_order', None)
        if order is not None:
            if 'results' in validated_data:
                raise serializers.ValidationError('Save results separately from reordering.')
            validated_data['exercises'] = [instance.exercises[i] for i in order]
            validated_data['results'] = [instance.results[i] if i < len(instance.results) else {'done': False, 'actual': ''} for i in order]
        return super().update(instance, validated_data)

    timer = WorkoutTimerSerializer(required=False)
    exercises = ExerciseSerializer(many=True, read_only=True)
    results = ResultSerializer(many=True, required=False)
    effort = serializers.IntegerField(min_value=1,max_value=10,allow_null=True,required=False)
    actual_minutes = serializers.IntegerField(min_value=1,max_value=1440,allow_null=True,required=False)
    class Meta:
        model = Session
        exclude = ['user']
        read_only_fields = ['name','category','minutes','exercises']
    def validate_cycle(self, value):
        if value and value.user_id != self.context['request'].user.id:
            raise serializers.ValidationError('Invalid cycle.')
        return value
    def validate(self, attrs):
        if self.instance:
            results = attrs.get('results', self.instance.results)
            if results and len(results) != len(self.instance.exercises):
                raise serializers.ValidationError('Results must match the workout exercises.')
            if attrs.get('status', self.instance.status) == 'completed':
                timer = attrs.get('timer', self.instance.timer)
                if timer.get('running_since') is not None:
                    raise serializers.ValidationError({'timer':'Stop the timer before completing.'})
                if len(results) != len(self.instance.exercises) or not all(r['done'] for r in results):
                    raise serializers.ValidationError('Finish each exercise before completing the workout.')
                if not attrs.get('actual_minutes', self.instance.actual_minutes) or not attrs.get('effort', self.instance.effort):
                    raise serializers.ValidationError('Record duration and effort before completing.')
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
        def value(key):
            return attrs.get(key, getattr(self.instance, key, None))
        required_dimensions = ['edge_mm'] if value('measurement') == 'peak_force' else ['edge_mm', 'duration_seconds']
        for key in required_dimensions:
            if value(key) is None or value(key) <= 0:
                raise serializers.ValidationError({key:'Must be greater than zero.'})
        if value('bodyweight') is not None and value('bodyweight') <= 0:
            raise serializers.ValidationError({'bodyweight':'Must be greater than zero.'})
        if value('measurement') in ['peak_force', 'ten_second'] and value('protocol') != 'force_sensor':
            raise serializers.ValidationError({'protocol':'Force assessments require the force sensor protocol.'})
        if value('measurement') == 'ten_second' and value('duration_seconds') != 10:
            raise serializers.ValidationError({'duration_seconds':'A 10-second average must have a duration of 10 seconds.'})
        if value('measurement') == 'peak_force':
            attrs['duration_seconds'] = None
        paired = value('hand') == 'separate'
        fields = ['left_load', 'right_load'] if paired else ['load']
        completed = attrs.get('status', getattr(self.instance, 'status', 'completed')) == 'completed'
        for key in fields:
            result = value(key)
            if completed and result is None:
                raise serializers.ValidationError({key:'Record a result before completing the assessment.'})
            if result is not None and value('protocol') != 'weighted_hang' and result < 0:
                raise serializers.ValidationError({key:'Must not be negative for this protocol.'})
            if result is not None and value('protocol') == 'weighted_hang' and result < 0 and (value('bodyweight') is None or value('bodyweight') + result <= 0):
                raise serializers.ValidationError({key:'For assisted hangs, enter bodyweight greater than assistance.'})
        for key in (['load'] if paired else ['left_load', 'right_load']):
            attrs[key] = None
        return attrs

class TrainingGoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrainingGoal
        fields = ["name", "date"]
