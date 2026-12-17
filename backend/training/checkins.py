from datetime import timedelta
from decimal import Decimal
from django.utils import timezone
from django.utils.crypto import salted_hmac
from rest_framework import serializers
from .models import Cycle, Session, TrainingCheckIn, HealthCheckPreference

SORE_AREAS = [
    'fingers',
    'forearms',
    'elbows',
    'shoulders',
    'back',
    'core',
    'hips',
    'knees',
    'legs',
    'other',
]


class CheckInInput(serializers.Serializer):
    weight = serializers.DecimalField(
        max_digits=6, decimal_places=2, min_value=Decimal('0.01'), required=False
    )
    weight_unit = serializers.ChoiceField(choices=['kg', 'lb'], required=False)
    creatine_grams = serializers.DecimalField(
        max_digits=6, decimal_places=2, min_value=Decimal('0'), required=False
    )
    date = serializers.DateField()
    skipped = serializers.BooleanField(default=False)
    recovery = serializers.IntegerField(min_value=1, max_value=5, required=False)
    new_injury = serializers.BooleanField(required=False)
    injury_notes = serializers.CharField(
        max_length=300, allow_blank=True, required=False, default=''
    )
    sore_areas = serializers.ListField(
        child=serializers.ChoiceField(choices=SORE_AREAS),
        max_length=len(SORE_AREAS),
        required=False,
        default=list,
    )

    def validate(self, attrs):
        if abs((attrs['date'] - timezone.now().date()).days) > 1:
            raise serializers.ValidationError('Use today’s local date for a check-in.')
        if not attrs['skipped'] and ('recovery' not in attrs or 'new_injury' not in attrs):
            raise serializers.ValidationError('Choose recovery and whether there is a new injury.')
        if ('weight' in attrs) != ('weight_unit' in attrs):
            raise serializers.ValidationError('Provide weight and unit together.')
        if (
            'creatine_grams' in attrs
            and not HealthCheckPreference.objects.filter(
                user=self.context['request'].user, track_creatine=True
            ).exists()
        ):
            raise serializers.ValidationError('Enable creatine tracking in Health check first.')
        attrs['sore_areas'] = list(dict.fromkeys(attrs['sore_areas']))
        if not attrs.get('new_injury'):
            attrs['injury_notes'] = ''
        return attrs


def home_checkin_due(user, today):
    frequency = (
        HealthCheckPreference.objects.filter(user=user).values_list('frequency', flat=True).first()
        or 'weekly'
    )
    interval = {'daily': 1, 'weekly': 7, 'biweekly': 14}.get(frequency)
    if interval is None:
        return False
    latest = (
        TrainingCheckIn.objects.filter(user=user, skipped=False)
        .order_by('-recorded_date')
        .values_list('recorded_date', flat=True)
        .first()
    )
    return latest is None or (today - latest).days >= interval


def due_checkin(session, today):
    if session.kind != 'training' or session.status != 'planned':
        return None
    cycle = (
        session.cycle
        if session.cycle_id
        else Cycle.objects.filter(user=session.user, start__lte=today, end__gte=today)
        .order_by('-start', 'id')
        .first()
    )
    if not cycle or not cycle.start <= today <= cycle.end:
        return None
    frequency = (
        HealthCheckPreference.objects.filter(user=session.user)
        .values_list('frequency', flat=True)
        .first()
        or 'weekly'
    )
    if frequency == 'off':
        return None
    if frequency != 'every_workout' and not home_checkin_due(session.user, today):
        return None
    records = TrainingCheckIn.objects.filter(user=session.user, source='prompt')
    if frequency in ['every_workout', 'daily']:
        if frequency == 'every_workout':
            if records.filter(session=session).exists():
                return None
            key = f'{session.user_id}:workout:{session.id}'
        else:
            if records.filter(recorded_date=today).exists():
                return None
            key = f'{session.user_id}:daily:{today}'
        return {'cycle': cycle, 'week_start': today, 'scheduled_date': today, 'prompt_key': key}
    interval = 14 if frequency == 'biweekly' else 7
    start = cycle.start + timedelta(days=((today - cycle.start).days // interval) * interval)
    end = min(start + timedelta(days=interval - 1), cycle.end)
    if records.filter(cycle=cycle, recorded_date__gte=start, recorded_date__lte=end).exists():
        return None
    # Choose among actual training dates so a one-workout week still gets a check-in.
    candidates = (
        Session.objects.filter(user=session.user, kind='training', date__gte=start, date__lte=end)
        .filter(models_cycle_filter(cycle))
        .values_list('date', flat=True)
        .distinct()
    )
    dates = sorted(set(candidates)) or [today]
    seed = int(
        salted_hmac('training-checkin', f'{session.user_id}:{cycle.id}:{start}').hexdigest(), 16
    )
    scheduled = dates[seed % len(dates)]
    if today < scheduled:
        return None
    return {
        'cycle': cycle,
        'week_start': start,
        'scheduled_date': scheduled,
        'prompt_key': f'{session.user_id}:{cycle.id}:{frequency}:{start}',
    }


def models_cycle_filter(cycle):
    from django.db.models import Q

    return Q(cycle=cycle) | Q(cycle__isnull=True)


class HealthFrequencyInput(serializers.Serializer):
    track_creatine = serializers.BooleanField(required=False)
    frequency = serializers.ChoiceField(
        choices=['off', 'every_workout', 'daily', 'weekly', 'biweekly']
    )
