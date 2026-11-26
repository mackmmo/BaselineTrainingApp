from django.conf import settings
from django.db import models

class Cycle(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    start = models.DateField()
    end = models.DateField()

class Workout(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=20, choices=[(x,x) for x in ['Strength','Endurance','Technique','Recovery']])
    minutes = models.PositiveIntegerField(default=45)
    exercises = models.JSONField(default=list)

class Session(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    cycle = models.ForeignKey(Cycle, on_delete=models.SET_NULL, null=True, blank=True)
    date = models.DateField()
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=20)
    minutes = models.PositiveIntegerField()
    exercises = models.JSONField(default=list)
    results = models.JSONField(default=list)
    status = models.CharField(max_length=20, default='planned', choices=[(x,x) for x in ['planned','in_progress','completed']])
    actual_minutes = models.PositiveIntegerField(null=True, blank=True)
    effort = models.PositiveSmallIntegerField(null=True, blank=True)
    notes = models.TextField(blank=True)
