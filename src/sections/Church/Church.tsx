import { LocationSection } from '../../components/LocationSection/LocationSection';
import { wedding } from '../../config/wedding.config';
import { EVENTS } from '../../lib/analytics';

/** Religious ceremony — emerges from the ivory page as a framed print that widens into the scene. */
export function Church() {
  return (
    <LocationSection id="ceremony" venue={wedding.ceremony} matte="light" align="center" mapsEvent={EVENTS.mapsChurch} />
  );
}
