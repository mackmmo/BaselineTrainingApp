"""Session-owned workout snapshots; legacy flat fields are compatibility projections."""

from copy import deepcopy
from uuid import uuid4
from .models import SessionWorkout


def snapshot(session, workout, position=0):
    # Scheduled copies get their own exercise IDs so repeated templates never share timer entries.
    exercises = deepcopy(workout.exercises)
    for exercise in exercises:
        exercise['id'] = str(uuid4())
    return SessionWorkout.objects.create(
        session=session,
        source=workout,
        position=position,
        name=workout.name,
        category=workout.category,
        minutes=workout.minutes,
        exercises=exercises,
        results=[{'done': False, 'actual': ''} for _ in exercises],
    )


def blocks_for(session):
    if session.kind == 'climbing':
        return []
    blocks = list(session.workout_blocks.all())
    # Supports old imports/direct model creation; migration handles existing records.
    if not blocks:
        exercises = deepcopy(session.exercises)
        for exercise in exercises:
            exercise.setdefault('id', str(uuid4()))
        blocks = [
            SessionWorkout.objects.create(
                session=session,
                name=session.name,
                category=session.category,
                minutes=session.minutes,
                exercises=exercises,
                results=session.results,
            )
        ]
    return blocks


def project(session, blocks):
    active = [b for b in blocks if not b.dropped]
    session.exercises = [deepcopy(e) for b in active for e in b.exercises]
    session.results = [
        deepcopy(b.results[i]) if i < len(b.results) else {'done': False, 'actual': ''}
        for b in active
        for i in range(len(b.exercises))
    ]
    session.minutes = sum(b.minutes for b in active)
    session.save(update_fields=['exercises', 'results', 'minutes'])
