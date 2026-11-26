from django.urls import path, include
from rest_framework.routers import DefaultRouter
from training.views import auth, health, CycleViewSet, WorkoutViewSet, SessionViewSet
router = DefaultRouter()
router.register('cycles',CycleViewSet)
router.register('workouts',WorkoutViewSet)
router.register('sessions',SessionViewSet)
urlpatterns = [path('api/auth/',auth),path('api/health/',health),path('api/',include(router.urls))]
