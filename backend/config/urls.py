from django.urls import path, include
from rest_framework.routers import DefaultRouter
from training.views import (
    profile,
    health_preferences,
    TrainingCheckInViewSet,
    analytics,
    auth,
    health,
    dashboard_preferences,
    training_goal,
    day_order,
    CycleViewSet,
    WorkoutViewSet,
    SessionViewSet,
    AssessmentViewSet,
)
from training.views import LibraryExerciseViewSet, GoalViewSet

router = DefaultRouter()
router.register('goals', GoalViewSet)
router.register('exercises', LibraryExerciseViewSet)
router.register('check-ins', TrainingCheckInViewSet, basename='check-in')
router.register('cycles', CycleViewSet)
router.register('workouts', WorkoutViewSet)
router.register('sessions', SessionViewSet)
router.register('assessments', AssessmentViewSet)
urlpatterns = [
    path('api/profile/', profile),
    path('api/health-preferences/', health_preferences),
    path('api/analytics/', analytics),
    path('api/dashboard-preferences/', dashboard_preferences),
    path('api/day-order/', day_order),
    path('api/training-goal/', training_goal),
    path('api/auth/', auth),
    path('api/health/', health),
    path('api/', include(router.urls)),
]
