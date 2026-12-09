from django.urls import path, include
from rest_framework.routers import DefaultRouter
from training.views import auth, health, training_goal, CycleViewSet, WorkoutViewSet, SessionViewSet, AssessmentViewSet
router = DefaultRouter()
router.register('cycles',CycleViewSet)
router.register('workouts',WorkoutViewSet)
router.register('sessions',SessionViewSet)
router.register('assessments',AssessmentViewSet)
urlpatterns = [path('api/training-goal/',training_goal),path('api/auth/',auth),path('api/health/',health),path('api/',include(router.urls))]
