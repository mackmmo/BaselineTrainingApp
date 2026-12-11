from django.urls import path, include
from rest_framework.routers import DefaultRouter
from training.views import analytics, auth, health, dashboard_preferences, training_goal, day_order, CycleViewSet, WorkoutViewSet, SessionViewSet, AssessmentViewSet
router = DefaultRouter()
router.register('cycles',CycleViewSet)
router.register('workouts',WorkoutViewSet)
router.register('sessions',SessionViewSet)
router.register('assessments',AssessmentViewSet)
urlpatterns = [path('api/analytics/',analytics),path('api/dashboard-preferences/',dashboard_preferences),path('api/day-order/',day_order),path('api/training-goal/',training_goal),path('api/auth/',auth),path('api/health/',health),path('api/',include(router.urls))]
