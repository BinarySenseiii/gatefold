import { sourceNames, type ProviderId, type Track } from '@/modules/catalog';
import { isFinished, isUnderWay, type Place } from '@/modules/listening';
import { capital, runningTime } from '@/ui/format';

export function howLong({ duration }: Pick<Track, 'duration'>, place?: Place): string {
  const whole = place?.duration || duration;
  if (place && isFinished(place)) return 'Heard';
  if (place && isUnderWay(place) && whole) return `${runningTime(whole - place.seconds)} left`;
  return whole ? runningTime(whole) : '';
}

export const shareHeard = (place: Place) =>
  isFinished(place) ? 1 : place.duration ? Math.min(1, place.seconds / place.duration) : 0;

export const noShows = (unavailable: ProviderId[]) =>
  unavailable.length
    ? `${capital(sourceNames(unavailable))} did not answer. Try again in a moment.`
    : 'Nothing is being played here just now.';
