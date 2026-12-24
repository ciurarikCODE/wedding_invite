import { LocationSection } from '../../components/LocationSection/LocationSection';
import { wedding } from '../../config/wedding.config';
import { EVENTS } from '../../lib/analytics';

/** Wedding reception — same visual language as the ceremony, rising out of the night. */
export function Reception() {
  return (
    <LocationSection
      id="reception"
      venue={wedding.reception}
      matte="dark"
      align="start"
      overlapBelow
      mapsEvent={EVENTS.mapsReception}
    />
  );
}
