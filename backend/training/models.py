from django.conf import settings
from django.db import models


class Cycle(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    start = models.DateField()
    end = models.DateField()
    color = models.CharField(max_length=7, default='#687d52')


class LibraryExercise(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    exercise = models.JSONField()
    is_shared = models.BooleanField(default=False)


class Workout(models.Model):
    is_shared = models.BooleanField(default=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    category = models.CharField(
        max_length=20, choices=[(x, x) for x in ['Strength', 'Endurance', 'Technique', 'Recovery']]
    )
    minutes = models.PositiveIntegerField(default=45)
    exercises = models.JSONField(default=list)


class Session(models.Model):
    climbing_scope = models.CharField(max_length=40, blank=True)
    scope_name = models.CharField(max_length=120, blank=True)
    scope_params = models.JSONField(default=dict, blank=True)
    load_previous = models.BooleanField(default=False)
    unplanned = models.BooleanField(default=False)
    kind = models.CharField(
        max_length=10,
        default='training',
        choices=[('training', 'Training'), ('climbing', 'Climbing')],
    )
    climbing_location = models.CharField(
        max_length=7,
        blank=True,
        choices=[('indoor', 'Indoor'), ('outdoor', 'Outdoor'), ('board', 'Board')],
    )
    board_type = models.CharField(
        max_length=16,
        blank=True,
        choices=[
            ('moon', 'MoonBoard'),
            ('tension', 'Tension Board'),
            ('kilter', 'Kilter Board'),
            ('spray', 'Home Spray Wall'),
        ],
    )
    climbing_type = models.CharField(
        max_length=10, blank=True, choices=[(x, x) for x in ['bouldering', 'rope', 'sport', 'trad']]
    )
    climbs = models.JSONField(default=list, blank=True)

    position = models.PositiveIntegerField(default=0)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    cycle = models.ForeignKey(Cycle, on_delete=models.SET_NULL, null=True, blank=True)
    date = models.DateField()
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=20)
    minutes = models.PositiveIntegerField()
    exercises = models.JSONField(default=list)
    results = models.JSONField(default=list)
    status = models.CharField(
        max_length=20,
        default='planned',
        choices=[(x, x) for x in ['planned', 'in_progress', 'completed']],
    )
    timer = models.JSONField(default=dict, blank=True)
    actual_minutes = models.PositiveIntegerField(null=True, blank=True)
    effort = models.PositiveSmallIntegerField(null=True, blank=True)
    notes = models.TextField(blank=True)


class Assessment(models.Model):
    position = models.PositiveIntegerField(default=0)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    cycle = models.ForeignKey(Cycle, on_delete=models.SET_NULL, null=True, blank=True)
    date = models.DateField()
    protocol = models.CharField(
        max_length=20, choices=[(x, x) for x in ['weighted_hang', 'block_lift', 'force_sensor']]
    )
    measurement = models.CharField(
        max_length=20,
        default='custom',
        choices=[
            ('custom', 'Custom'),
            ('peak_force', 'Peak force'),
            ('ten_second', '10-second average force'),
        ],
    )
    hand = models.CharField(
        max_length=10, choices=[(x, x) for x in ['both', 'left', 'right', 'separate']]
    )
    grip = models.CharField(max_length=80)
    edge_mm = models.DecimalField(max_digits=5, decimal_places=1)
    duration_seconds = models.DecimalField(max_digits=6, decimal_places=1, null=True, blank=True)
    status = models.CharField(
        max_length=10,
        default='completed',
        choices=[('planned', 'planned'), ('completed', 'completed')],
    )
    load = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True)
    left_load = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True)
    right_load = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True)
    unit = models.CharField(max_length=3, choices=[('kg', 'kg'), ('lb', 'lb')])
    bodyweight = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    notes = models.CharField(max_length=1000, blank=True)


class TrainingGoal(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='training_goals'
    )
    performance_start = models.DateField(null=True, blank=True)
    performance_end = models.DateField(null=True, blank=True)
    name = models.CharField(max_length=120)
    date = models.DateField()


class SessionWorkout(models.Model):
    day_position = models.PositiveIntegerField(null=True, blank=True)
    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='workout_blocks')
    source = models.ForeignKey(Workout, null=True, blank=True, on_delete=models.SET_NULL)
    position = models.PositiveIntegerField(default=0)
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=20)
    minutes = models.PositiveIntegerField(default=45)
    dropped = models.BooleanField(default=False)
    exercises = models.JSONField(default=list)
    results = models.JSONField(default=list)

    class Meta:
        ordering = ['position', 'id']


class DashboardPreference(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    settings = models.JSONField(default=dict)


class HealthCheckPreference(models.Model):
    track_creatine = models.BooleanField(default=False)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    frequency = models.CharField(
        max_length=20,
        default='weekly',
        choices=[(x, x) for x in ['off', 'every_workout', 'daily', 'weekly', 'biweekly']],
    )


class TrainingCheckIn(models.Model):
    weight = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    weight_unit = models.CharField(max_length=2, choices=[('kg', 'kg'), ('lb', 'lb')], blank=True)
    creatine_grams = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    source = models.CharField(
        max_length=10, default='prompt', choices=[('prompt', 'Prompt'), ('manual', 'Manual')]
    )
    prompt_key = models.CharField(max_length=150, unique=True, null=True, blank=True)

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    cycle = models.ForeignKey(Cycle, on_delete=models.SET_NULL, null=True, blank=True)
    session = models.ForeignKey(
        Session, on_delete=models.SET_NULL, null=True, related_name='checkins'
    )
    week_start = models.DateField()
    scheduled_date = models.DateField()
    recorded_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    skipped = models.BooleanField(default=False)
    recovery = models.PositiveSmallIntegerField(null=True, blank=True)
    new_injury = models.BooleanField(null=True, blank=True)
    injury_notes = models.CharField(max_length=300, blank=True)
    sore_areas = models.JSONField(default=list, blank=True)


class UserProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='training_profile'
    )
    weight = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    weight_unit = models.CharField(max_length=2, choices=[('kg', 'kg'), ('lb', 'lb')], default='kg')
