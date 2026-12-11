"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

const LOCATION_STORAGE_KEY = "hermarket_location";
const SKIPPED_STORAGE_KEY = "hermarket_location_skipped";
const DEFAULT_RADIUS_KM = 25;

const LocationContext = createContext({
  location: null,
  radiusKm: DEFAULT_RADIUS_KM,
  ready: false,
  hasSkipped: false,
  isGateOpen: false,
  gateMode: "initial",
  setLocation: () => {},
  clearLocation: () => {},
  setRadiusKm: () => {},
  openGate: () => {},
  closeGate: () => {},
  skipGate: () => {},
});

/**
 * Safely read saved location from localStorage.
 */
function readSavedLocation() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.lat === "number" &&
      typeof parsed?.lng === "number" &&
      typeof parsed?.label === "string" &&
      parsed.label.trim().length > 0
    ) {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        label: parsed.label.trim(),
      };
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
  return null;
}

/**
 * Safely read whether the user skipped the location gate this session.
 */
function readSkippedFlag() {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(SKIPPED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Provides the user's selected neighbourhood/area, default radius (25 km),
 * and controls to open (in "initial" or "change" mode), close, clear, or skip the LocationGate.
 */
export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(null);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [ready, setReady] = useState(false);
  const [hasSkipped, setHasSkipped] = useState(false);
  const [isGateOpen, setIsGateOpen] = useState(false);
  const [gateMode, setGateMode] = useState("initial");

  // Hydrate saved location from localStorage on client mount
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      const saved = readSavedLocation();
      const skipped = readSkippedFlag();
      await Promise.resolve();
      if (cancelled) return;
      setLocationState(saved);
      setHasSkipped(skipped);
      setReady(true);
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const setLocation = useCallback((nextLocation) => {
    if (
      !nextLocation ||
      typeof nextLocation.lat !== "number" ||
      typeof nextLocation.lng !== "number"
    ) {
      return;
    }

    const cleanLocation = {
      lat: nextLocation.lat,
      lng: nextLocation.lng,
      label: (nextLocation.label || "Selected area").trim(),
    };

    setLocationState(cleanLocation);
    setHasSkipped(false);

    try {
      window.localStorage.setItem(
        LOCATION_STORAGE_KEY,
        JSON.stringify(cleanLocation)
      );
      window.sessionStorage.removeItem(SKIPPED_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Remove saved location and mark skipped so the initial gate doesn't immediately pop back up
  const clearLocation = useCallback(() => {
    setLocationState(null);
    setHasSkipped(true);
    setIsGateOpen(false);
    try {
      window.localStorage.removeItem(LOCATION_STORAGE_KEY);
      window.sessionStorage.setItem(SKIPPED_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const openGate = useCallback(
    (mode) => {
      const resolvedMode =
        mode === "change" || mode === "initial"
          ? mode
          : location
            ? "change"
            : "initial";
      setGateMode(resolvedMode);
      setIsGateOpen(true);
    },
    [location]
  );

  const closeGate = useCallback(() => {
    setIsGateOpen(false);
  }, []);

  const skipGate = useCallback(() => {
    setHasSkipped(true);
    setIsGateOpen(false);
    try {
      window.sessionStorage.setItem(SKIPPED_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <LocationContext.Provider
      value={{
        location,
        radiusKm,
        ready,
        hasSkipped,
        isGateOpen,
        gateMode,
        setLocation,
        clearLocation,
        setRadiusKm,
        openGate,
        closeGate,
        skipGate,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

/**
 * Hook for accessing the saved buyer location and LocationGate controls.
 */
export function useLocation() {
  return useContext(LocationContext);
}
