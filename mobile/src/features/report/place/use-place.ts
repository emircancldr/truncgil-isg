import type { CatalogSite } from "@isg/api-client";
import { allowedOnSites, nearestSite, placeOnSites, type LngLat } from "@isg/api-client/report";
import * as Location from "expo-location";
import { useCallback, useRef, useState } from "react";

const FIX_TIMEOUT_MS = 12_000;

export type GpsProblem = "denied" | "failed";

/** One GPS fix, or the reason there is none. */
async function readGps(): Promise<Location.LocationObject | GpsProblem> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (!(await Location.requestForegroundPermissionsAsync()).granted) {
      return "denied";
    }
    const timeout = new Promise<"failed">((resolve) => {
      timer = setTimeout(() => resolve("failed"), FIX_TIMEOUT_MS);
    });
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      timeout,
    ]);
  } catch {
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Where the hazard is. A GPS fix on a site puts the pin there; one off the sites, or none at all,
 * puts it at the site's centre to be moved by hand. The pin never leaves a site (FR-BLD-03).
 */
export function usePlace(sites: readonly CatalogSite[]) {
  const [position, setPosition] = useState<LngLat | null>(null);
  const [accuracy, setAccuracy] = useState<number>();
  const [locating, setLocating] = useState(false);
  const [gpsProblem, setGpsProblem] = useState<GpsProblem | null>(null);
  const [refused, setRefused] = useState(false);
  const started = useRef(false);

  const locate = useCallback(async () => {
    started.current = true;
    setLocating(true);
    setGpsProblem(null);
    setRefused(false);
    const fix = await readGps();
    setLocating(false);
    if (typeof fix === "string") {
      setGpsProblem(fix);
      return;
    }
    setPosition([fix.coords.longitude, fix.coords.latitude]);
    setAccuracy(fix.coords.accuracy ?? undefined);
  }, []);

  /** Asks the GPS on the first visit to the step only. */
  const start = useCallback(() => {
    if (!started.current) {
      void locate();
    }
  }, [locate]);

  /** Moves the pin by hand; false when the point is off the sites and the pin stays. */
  const move = useCallback(
    (point: LngLat) => {
      const allowed = allowedOnSites(point, sites);
      setRefused(!allowed);
      if (allowed) {
        setPosition(point);
        setAccuracy(undefined);
        setGpsProblem(null);
      }
      return allowed;
    },
    [sites],
  );

  // Worked out on every render, so sites that load after the fix get the same rule.
  const centre = nearestSite(null, sites)?.center?.coordinates;
  const placed = position
    ? placeOnSites(position, sites)
    : { position: centre ? ([centre[0], centre[1]] as LngLat) : null, outside: false };

  return {
    pin: locating && !position ? null : placed.position,
    outside: placed.outside,
    /** Metres, while the pin stands on a GPS fix. */
    accuracy: placed.outside ? undefined : accuracy,
    locating,
    gpsProblem,
    refused,
    locate,
    start,
    move,
  };
}

export type Place = ReturnType<typeof usePlace>;
