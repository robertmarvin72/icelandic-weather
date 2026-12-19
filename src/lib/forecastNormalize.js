// src/lib/forecastNormalize.js

// Ticket #518A — a measured wind/gust sample must be a number, finite and
// >= 0. Real 0 is valid. Null, undefined, missing/sparse/short arrays
// (read as undefined), strings, booleans, negative and non-finite values
// are all unavailable, never coerced into a measured value here.
function isValidMeasurement(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

export function normalizeDailyToScoreInput(daily, hourly = null) {
  if (!daily?.time || !Array.isArray(daily.time)) return [];

  const {
    time,
    temperature_2m_max,
    temperature_2m_min,
    precipitation_sum,
    windspeed_10m_max,
    windgusts_10m_max,
    winddirection_10m_dominant,
    weathercode,
  } = daily;

  function getTimeWeight(hour) {
    if (hour >= 0 && hour < 6) return 0.45;
    if (hour >= 6 && hour < 9) return 0.75;
    if (hour >= 9 && hour < 22) return 1.0;
    return 0.75;
  }

  function getDayHourlyMetrics(hourly, date, dayCode = null, tmax = null) {
    if (!hourly?.time || !Array.isArray(hourly.time)) return null;

    const times = hourly.time;
    const winds = Array.isArray(hourly.windspeed_10m) ? hourly.windspeed_10m : [];
    const gusts = Array.isArray(hourly.windgusts_10m) ? hourly.windgusts_10m : [];
    const rains = Array.isArray(hourly.precipitation) ? hourly.precipitation : [];

    let windMax = null;
    let windGust = null;
    let rain = 0;
    let found = false;
    // Ticket #518A — true until ANY matching hourly sample for this date is
    // invalid on that axis. One bad sample marks the WHOLE day's axis
    // unavailable (never a purported maximum computed over only the
    // remaining valid samples) — independent per axis, and independent of
    // rain's own existing (unchanged) coercion below.
    let windValid = true;
    let gustValid = true;

    let precipStartHour = null;
    let precipEndHour = null;
    let precipDurationHours = 0;
    let precipActiveHours = 0;

    const PRECIP_ACTIVE_THRESHOLD = 0.1;

    const SNOW_CODES = [71, 73, 75, 77, 85, 86];
    const RAIN_CODES = [51, 53, 55, 61, 63, 65, 80, 81, 82];

    for (let j = 0; j < times.length; j++) {
      const ts = String(times[j] ?? "");
      if (!ts.startsWith(date)) continue;

      found = true;

      // Ticket #518A — per-sample axis validity, read from the ORIGINAL
      // provider values (before any coercion below). Rain's own existing
      // `Number(x ?? 0)` coercion and the severe-floor/weighting math for
      // wind/gust are intentionally left exactly as they were — this is a
      // documented, retained limitation (an invalid sample can still
      // influence the severe-floor/rain-weight coupling the same way it
      // always has), not something this ticket fixes. Only the FINAL
      // returned windMax/windGust for the day is overridden to null below
      // when the axis is invalid.
      if (!isValidMeasurement(winds[j])) windValid = false;
      if (!isValidMeasurement(gusts[j])) gustValid = false;

      const hour = Number(ts.slice(11, 13));
      let weight = getTimeWeight(hour);

      const rawWind = Number(winds[j] ?? 0);
      const rawGust = Number(gusts[j] ?? 0);
      const rawRain = Number(rains[j] ?? 0);

      const severe = rawWind >= 22 || rawGust >= 28;
      if (severe) weight = Math.max(weight, 0.85);

      const weightedWind = rawWind * weight;
      const weightedGust = rawGust * weight;
      const weightedRain = rawRain * weight;

      windMax = windMax == null ? weightedWind : Math.max(windMax, weightedWind);
      windGust = windGust == null ? weightedGust : Math.max(windGust, weightedGust);
      rain += weightedRain;

      if (rawRain >= PRECIP_ACTIVE_THRESHOLD) {
        if (precipStartHour == null) precipStartHour = hour;
        precipEndHour = hour;
        precipDurationHours += 1;
        precipActiveHours += 1;
      }
    }

    if (!found) return null;

    let precipTimingBucket = null;
    if (precipStartHour != null) {
      if (precipStartHour >= 0 && precipStartHour < 6) precipTimingBucket = "overnight";
      else if (precipStartHour >= 6 && precipStartHour < 12) precipTimingBucket = "early";
      else if (precipStartHour >= 12 && precipStartHour < 18) precipTimingBucket = "midday";
      else precipTimingBucket = "late";
    }

    let precipType = null;
    if (rain >= PRECIP_ACTIVE_THRESHOLD) {
      if (SNOW_CODES.includes(Number(dayCode))) precipType = "snow";
      else if (RAIN_CODES.includes(Number(dayCode))) precipType = "rain";
      else precipType = Number(tmax) <= 1 ? "snow" : "rain";
    }

    return {
      windMax,
      windGust,
      windValid,
      gustValid,
      rain,
      precipStartHour,
      precipEndHour,
      precipDurationHours,
      precipActiveHours,
      precipTimingBucket,
      precipType,
    };
  }

  return time.map((date, i) => {
    const weighted = getDayHourlyMetrics(
      hourly,
      date,
      weathercode?.[i] ?? null,
      temperature_2m_max?.[i] ?? null
    );

    // Ticket #518A — normalizer-origin wind/gust availability. When matching
    // hourly samples exist (`weighted` non-null), they are used EXCLUSIVELY
    // — valid or not — and never fall back to the raw daily maximum via `??`
    // (the collision the approved prompt explicitly calls out): a day with
    // unusable hourly samples is unavailable, not silently rescued by the
    // daily field. Only when there are NO matching hourly samples at all do
    // we fall back to the existing daily field, each axis validated
    // independently; a genuine 0 stays 0, everything else becomes
    // explicitly unavailable rather than coerced.
    let windMax;
    let windGust;
    let windUnavailable;
    let gustUnavailable;

    if (weighted) {
      windUnavailable = !weighted.windValid;
      gustUnavailable = !weighted.gustValid;
      windMax = weighted.windValid ? weighted.windMax : null;
      windGust = weighted.gustValid ? weighted.windGust : null;
    } else {
      const dailyWind = windspeed_10m_max?.[i];
      const dailyGust = windgusts_10m_max?.[i];
      windUnavailable = !isValidMeasurement(dailyWind);
      gustUnavailable = !isValidMeasurement(dailyGust);
      windMax = windUnavailable ? null : dailyWind;
      windGust = gustUnavailable ? null : dailyGust;
    }

    return {
      date,
      tmax: temperature_2m_max?.[i] ?? null,
      tmin: temperature_2m_min?.[i] ?? null,
      rain: weighted?.rain ?? precipitation_sum?.[i] ?? null,
      windMax,
      windGust,
      // Ticket #518A — normalizer-origin unavailable flags. `false` for
      // every existing caller/fixture that never had an invalid sample;
      // scoreSiteDay only withholds a day's score when one of these is
      // explicitly true, never from windMax/windGust being null alone.
      windUnavailable,
      gustUnavailable,
      windDir: winddirection_10m_dominant?.[i] ?? null,
      code: weathercode?.[i] ?? null,
      precipStartHour: weighted?.precipStartHour ?? null,
      precipEndHour: weighted?.precipEndHour ?? null,
      precipDurationHours: weighted?.precipDurationHours ?? 0,
      precipActiveHours: weighted?.precipActiveHours ?? 0,
      precipTimingBucket: weighted?.precipTimingBucket ?? null,
      precipType: weighted?.precipType ?? null,
    };
  });
}
