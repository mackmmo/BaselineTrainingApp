from rest_framework import serializers
from .models import Cycle, Workout, Session

class ExerciseSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    target = serializers.CharField(max_length=200)

class ResultSerializer(serializers.Serializer):
    done = serializers.BooleanField()
    actual = serializers.CharField(max_length=200, allow_blank=True)

class CycleSerializer(serializers.ModelSerializer):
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

class SessionSerializer(serializers.ModelSerializer):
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
                if len(results) != len(self.instance.exercises) or not all(r['done'] for r in results):
                    raise serializers.ValidationError('Finish each exercise before completing the workout.')
                if not attrs.get('actual_minutes', self.instance.actual_minutes) or not attrs.get('effort', self.instance.effort):
                    raise serializers.ValidationError('Record duration and effort before completing.')
        return attrs
