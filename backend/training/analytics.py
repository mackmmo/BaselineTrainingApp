from collections import defaultdict
from datetime import timedelta
from types import SimpleNamespace
from rest_framework import serializers
from .models import Session

ACTIVITY_LABELS = {
    'bouldering': 'Bouldering',
    'hangboarding': 'Hangboarding',
    'strength': 'Strength',
    'recovery': 'Recovery',
    'physical_therapy': 'Physical Therapy',
    'route_climbing': 'Route climbing',
    'campus_board': 'Campus board',
    'warm_up': 'Warm-up',
    'unclassified': 'Unclassified',
}

CLIMBING_LABELS = {
    'bouldering': 'Bouldering',
    'rope': 'Rope climbing',
    'sport': 'Sport climbing',
    'trad': 'Trad climbing',
}

CLIMBING_ACTIVITIES = {
    'indoor:bouldering': 'Gym bouldering',
    'indoor:rope': 'Gym routes',
    'outdoor:bouldering': 'Outdoor bouldering',
    'outdoor:sport': 'Outdoor sport',
    'outdoor:trad': 'Outdoor trad',
    **{'board:' + key: label for key, label in Session._meta.get_field('board_type').choices},
}


def climbing_selection():
    return serializers.ListField(
        child=serializers.ChoiceField(choices=list(CLIMBING_ACTIVITIES)),
        allow_empty=False,
        max_length=len(CLIMBING_ACTIVITIES),
        required=False,
    )


class ChartDimensions(serializers.Serializer):
    group = serializers.ChoiceField(
        choices=['activity', 'scope', 'exercise', 'workout', 'category', 'day', 'week', 'month']
    )
    climbingActivities = climbing_selection()
    discipline = serializers.ChoiceField(choices=['all', 'bouldering', 'rope'], required=False)
    medium = serializers.ChoiceField(choices=['indoor', 'outdoor', 'board'], required=False)
    board = serializers.ChoiceField(
        choices=Session._meta.get_field('board_type').choices, required=False
    )
    scope = serializers.RegexField(
        r'^(?:[a-z0-9-]+|custom:[1-9][0-9]*)$', max_length=40, required=False
    )

    def validate(self, attrs):
        if attrs.get('board') and attrs.get('medium', 'board') != 'board':
            raise serializers.ValidationError('Select Board as the medium to filter by board.')
        if attrs.get('discipline') == 'rope' and (
            attrs.get('board') or attrs.get('medium') == 'board'
        ):
            raise serializers.ValidationError('Board climbing requires bouldering.')
        if attrs['metric'] in ['sessions', 'rpe', 'finger_strength'] and attrs['group'] not in [
            'day',
            'week',
            'month',
        ]:
            raise serializers.ValidationError('Group this metric by date.')
        return attrs


class AnalyticsQuery(ChartDimensions):
    metric = serializers.ChoiceField(choices=['time', 'count', 'sessions', 'rpe'])
    start = serializers.DateField(required=False, allow_null=True, default=None)
    end = serializers.DateField()

    def validate(self, attrs):
        if attrs['start'] and attrs['start'] > attrs['end']:
            raise serializers.ValidationError('Start date must be on or before end date.')
        return super().validate(attrs)


def filter_climbing(records, query):
    # Scope identifies an activity's prescription. Never expand it into sets or route rows.
    if query['group'] == 'scope' or any(
        query.get(k) for k in ('discipline', 'medium', 'board', 'scope', 'climbingActivities')
    ):
        records = records.filter(kind='climbing')
    if query.get('discipline') == 'bouldering':
        records = records.filter(climbing_type='bouldering')
    elif query.get('discipline') == 'rope':
        records = records.filter(climbing_type__in=['rope', 'sport', 'trad'])
    if query.get('medium'):
        records = records.filter(climbing_location=query['medium'])
    if query.get('board'):
        records = records.filter(climbing_location='board', board_type=query['board'])
    if query.get('scope'):
        records = records.filter(climbing_scope='' if query['scope'] == 'open' else query['scope'])
    return records


# Only completed records enter the chart. Keep missing exercise splits separate from measured time.
def aggregate(user, query):
    records = Session.objects.filter(
        user=user, status='completed', date__lte=query['end']
    ).prefetch_related('workout_blocks')
    if query['start']:
        records = records.filter(date__gte=query['start'])
    values, counts = defaultdict(float), defaultdict(int)
    allocated_ms = unallocated_ms = 0
    session_count = climbing_count = 0
    group, metric = query['group'], query['metric']

    def bucket(date):
        if group == 'month':
            return date.strftime('%Y-%m')
        if group == 'week':
            return (date - timedelta(days=date.weekday())).isoformat()
        return date.isoformat()

    def add(label, amount):
        values[label] += amount
        counts[label] += 1

    selected = query.get('climbingActivities')
    records = filter_climbing(records, query)
    scope_labels = {}
    if group == 'scope':
        # Group custom scopes by ID even if the owner renamed them.
        for key, name in records.order_by('-date', '-id').values_list(
            'climbing_scope', 'scope_name'
        ):
            scope_labels.setdefault(key, name or key or 'Open climbing')
        from collections import Counter

        duplicates = Counter(scope_labels.values())
        scope_labels = {
            key: f'{name} ({key})' if duplicates[name] > 1 else name
            for key, name in scope_labels.items()
        }
    for session in records:
        if selected:
            activity = f'{session.climbing_location}:{session.board_type or session.climbing_type}'
            if activity not in selected:
                continue
        session_count += 1
        date_key = bucket(session.date)
        if metric == 'sessions':
            add(date_key, 1)
            continue
        if metric == 'rpe':
            if session.effort is not None:
                add(date_key, session.effort)
            continue
        if session.kind == 'climbing':
            climbing_count += 1
            # Legacy multi-select charts retain their detailed climbing labels.
            style = (
                session.get_board_type_display()
                if session.board_type
                else CLIMBING_LABELS.get(session.climbing_type, 'Climbing')
            )
            if selected:
                style = CLIMBING_ACTIVITIES[activity]
            elif group == 'activity':
                style = 'Bouldering' if session.climbing_type == 'bouldering' else 'Route climbing'
            if group == 'scope':
                style = scope_labels[session.climbing_scope]
            label = date_key if group in ['day', 'week', 'month'] else style
            if metric == 'count':
                add(label, 1)
            elif metric == 'time':
                timer = session.timer or {}
                duration = (
                    timer.get('elapsed_ms', 0)
                    if timer.get('started_at') is not None
                    else (session.actual_minutes or 0) * 60000
                )
                if duration:
                    add(label, duration / 60000)
                allocated_ms += duration
            continue
        # Older imports may predate SessionWorkout snapshots. Read their stored
        # session snapshot without creating database rows during an analytics query.
        workouts = list(session.workout_blocks.all()) or [
            SimpleNamespace(
                name=session.name,
                category=session.category,
                dropped=False,
                exercises=session.exercises,
                results=session.results,
            )
        ]
        if metric == 'count':
            for workout in workouts:
                if workout.dropped:
                    continue
                if group in ['activity', 'exercise']:
                    for index, exercise in enumerate(workout.exercises):
                        if workout.results and (
                            index >= len(workout.results) or not workout.results[index].get('done')
                        ):
                            continue
                        label = (
                            ACTIVITY_LABELS.get(exercise.get('activity'), 'Unclassified')
                            if group == 'activity'
                            else exercise['name']
                        )
                        add(label, 1)
                else:
                    add(
                        {'workout': workout.name, 'category': workout.category}.get(
                            group, date_key
                        ),
                        1,
                    )
            continue
        timer = session.timer or {}
        timings = timer.get('exercise_ms', {})
        total = timer.get('elapsed_ms') or (session.actual_minutes or 0) * 60000
        # Old manual timer corrections could leave a longer exercise behind.
        # Keep independently valid splits. Ambiguous totals stay unallocated.
        timings = {
            key: ms
            for key, ms in timings.items()
            if isinstance(ms, (int, float)) and 0 < ms <= 86400000 and (not total or ms <= total)
        }
        if total and sum(timings.values()) > total:
            timings = {}
        if not total:
            total = sum(timings.values())
        matched = 0
        for workout in workouts:
            for exercise in workout.exercises:
                duration = timings.pop(exercise.get('id'), 0)
                if not isinstance(duration, (float, int)) or duration <= 0:
                    continue
                matched += duration
                label = {
                    'activity': ACTIVITY_LABELS.get(exercise.get('activity'), 'Unclassified'),
                    'exercise': exercise['name'],
                    'workout': workout.name,
                    'category': workout.category,
                }.get(group, date_key)
                add(label, duration / 60000)
        # Keep older/manual totals and orphaned/deleted exercise time visible.
        remainder = max(0, total - matched)
        # A session total is attributable at the workout/category level when
        # every snapshot has the same label, even without an exercise ledger.
        # Include dropped snapshots: recorded time may have been spent on them.
        if remainder and group in ['workout', 'category']:
            labels = {
                workout.name if group == 'workout' else workout.category for workout in workouts
            }
            if len(labels) == 1:
                add(labels.pop(), remainder / 60000)
                matched += remainder
                remainder = 0
        if remainder:
            add(
                date_key if group in ['day', 'week', 'month'] else 'Unallocated time',
                remainder / 60000,
            )
        allocated_ms += matched
        unallocated_ms += remainder
    data = [
        {
            'label': label,
            'value': amount / counts[label] if metric == 'rpe' else amount,
            'count': counts[label],
        }
        for label, amount in values.items()
    ]
    data.sort(
        key=(lambda r: r['label'])
        if group in ['day', 'week', 'month']
        else (lambda r: (-r['value'], r['label']))
    )
    count_unit = (
        ('activities' if climbing_count == session_count else 'entries')
        if climbing_count
        else ('exercises' if group in ['activity', 'exercise'] else 'workouts')
    )
    if group == 'scope' or query.get('discipline'):
        count_unit = 'activities'
    return {
        'data': data,
        'unit': 'min'
        if metric == 'time'
        else 'RPE'
        if metric == 'rpe'
        else count_unit
        if metric == 'count'
        else 'sessions',
        'session_count': session_count,
        'allocated_minutes': allocated_ms / 60000,
        'unallocated_minutes': unallocated_ms / 60000,
    }
