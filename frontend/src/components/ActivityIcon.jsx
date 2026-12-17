import React from 'react';
import bouldering from '../assets/activity-icons/bouldering.svg';
import hangboarding from '../assets/activity-icons/hangboarding.svg';
import campus from '../assets/activity-icons/campus-board.svg';
import strength from '../assets/activity-icons/strength.svg';
import therapy from '../assets/activity-icons/physical-therapy.svg';
import recovery from '../assets/activity-icons/recovery.svg';
import warmup from '../assets/activity-icons/warm-up.svg';
import rope from '../assets/activity-icons/rope-climbing.svg';
import other from '../assets/activity-icons/other-activity.svg';
import { activityLabel } from '../features/workouts/activityTypes.js';

const icons = {
  bouldering,
  hangboarding,
  campus_board: campus,
  strength,
  physical_therapy: therapy,
  recovery,
  warm_up: warmup,
  route_climbing: rope,
  unclassified: other,
};
export function ActivityIcon({ activity }) {
  const label = activityLabel(activity);
  return (
    <img
      className="activity-icon"
      src={icons[activity] || other}
      alt={label}
      title={label}
      width="24"
      height="24"
    />
  );
}
