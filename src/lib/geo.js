/**
 * Geographic helpers for distance calculation, formatting, and browser geolocation.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Converts degrees to radians.
 */
function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Computes the straight-line distance in kilometres between two coordinates
 * using the Haversine formula. Returns null if any coordinate is missing.
 */
export function haversineKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 === null ||
    lat1 === undefined ||
    lon1 === null ||
    lon1 === undefined ||
    lat2 === null ||
    lat2 === undefined ||
    lon2 === null ||
    lon2 === undefined
  ) {
    return null;
  }

  const aLat = Number(lat1);
  const aLon = Number(lon1);
  const bLat = Number(lat2);
  const bLon = Number(lon2);

  if (
    Number.isNaN(aLat) ||
    Number.isNaN(aLon) ||
    Number.isNaN(bLat) ||
    Number.isNaN(bLon)
  ) {
    return null;
  }

  const dLat = toRadians(bLat - aLat);
  const dLon = toRadians(bLon - aLon);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(aLat)) *
      Math.cos(toRadians(bLat)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

/**
 * Returns structured distance parts { unit: "m" | "km", value } for translations.
 */
export function getDistanceParts(km) {
  if (km === null || km === undefined || Number.isNaN(Number(km))) {
    return null;
  }

  const value = Number(km);
  if (value < 1) {
    return {
      unit: "m",
      value: String(Math.round(value * 1000)),
    };
  }

  return {
    unit: "km",
    value: value.toFixed(1),
  };
}

/**
 * Formats a distance in km into a friendly English label such as "850 m away" or "2.3 km away".
 */
export function formatDistance(km) {
  const parts = getDistanceParts(km);
  if (!parts) return "";
  return parts.unit === "m"
    ? `${parts.value} m away`
    : `${parts.value} km away`;
}

/**
 * Formats a distance using the active LanguageContext t() function.
 */
export function formatTranslatedDistance(km, t) {
  const parts = getDistanceParts(km);
  if (!parts) return "";
  if (typeof t !== "function") {
    return formatDistance(km);
  }
  return parts.unit === "m"
    ? t("location.distanceMetersAway", { value: parts.value })
    : t("location.distanceKmAway", { value: parts.value });
}

/**
 * Wraps navigator.geolocation.getCurrentPosition in a Promise
 * with tagged error codes (err.geoCode) and friendly fallback messages.
 */
export function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      const err = new Error(
        "Your browser does not support location access. Please enter your address manually."
      );
      err.geoCode = "unsupported";
      reject(err);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === 1) {
          const err = new Error(
            "Location permission was denied. Please allow location access in your browser settings and try again."
          );
          err.geoCode = "denied";
          reject(err);
          return;
        }
        if (error.code === 3) {
          const err = new Error(
            "Location request timed out. Please check your connection or GPS and try again."
          );
          err.geoCode = "timeout";
          reject(err);
          return;
        }
        const err = new Error(
          "Unable to detect your location right now. Please try again."
        );
        err.geoCode = "unavailable";
        reject(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  });
}

/**
 * Returns a localized geolocation error message using err.geoCode and t().
 */
export function getGeoErrorMessage(err, t) {
  if (typeof t !== "function") {
    return err?.message || "Unable to detect your location right now.";
  }
  switch (err?.geoCode) {
    case "unsupported":
      return t("location.errGeoUnsupported");
    case "denied":
      return t("location.errGeoDenied");
    case "timeout":
      return t("location.errGeoTimeout");
    case "unavailable":
    default:
      return t("location.errGeoUnavailable");
  }
}

/**
 * Extracts a short, readable area label like "Koramangala, Bengaluru"
 * from a Nominatim reverse or search response object.
 */
export function formatNominatimLabel(item, fallback = "Your current area") {
  const addr = item?.address || {};
  const localPart =
    addr.suburb ||
    addr.neighbourhood ||
    addr.city_district ||
    addr.quarter ||
    addr.town ||
    addr.village ||
    addr.county ||
    "";
  const cityPart = addr.city || addr.state_district || addr.state || "";
  const parts = [...new Set([localPart, cityPart].filter(Boolean))];

  if (parts.length > 0) {
    return parts.join(", ");
  }

  if (item?.name) {
    return item.name;
  }

  if (typeof item?.display_name === "string" && item.display_name.trim()) {
    const splitParts = item.display_name
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    return splitParts.slice(0, 2).join(", ");
  }

  return fallback;
}

/**
 * Reverse-geocodes coordinates using OpenStreetMap Nominatim
 * and returns a short area label (falling back gracefully on network errors).
 */
export async function reverseGeocodeLabel(
  lat,
  lng,
  fallbackLabel = "Your current area"
) {
  try {
    const reverseUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const res = await fetch(reverseUrl, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      return fallbackLabel;
    }
    const data = await res.json();
    return formatNominatimLabel(data, fallbackLabel);
  } catch {
    return fallbackLabel;
  }
}
