"""One-point Open-Meteo evaluation. No key, no raw output or persistence."""
import argparse
import csv
import hashlib
import io
import json
import math
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
import urllib.error
import urllib.parse
import urllib.request

HOST = "https://api.open-meteo.com/v1/forecast"
EXPECTED_HASH = "8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6"
UNITS = {
    "temperature_2m": "°C", "cloud_cover": "%", "cloud_cover_low": "%",
    "visibility": "m", "snowfall": "cm", "snow_depth": "m", "rain": "mm",
    "precipitation": "mm", "wind_speed_10m": "m/s",
    "wind_gusts_10m": "m/s", "is_day": "",
}
LIMIT = 2 * 1024 * 1024


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def expected_times(day):
    start = datetime(day.year, day.month, day.day, tzinfo=timezone.utc) - timedelta(days=4)
    return [(start + timedelta(hours=i)).strftime("%Y-%m-%dT%H:%M") for i in range(168)]


def valid_value(name, value):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return False
    if name == "is_day":
        return value in (0, 1)
    if name.startswith("cloud_cover"):
        return 0 <= value <= 100
    return name == "temperature_2m" or value >= 0


def analyze(data, day):
    if not isinstance(data, dict) or data.get("error"):
        return {"verdict": "FAIL", "error_class": "api_or_schema_error"}
    hourly = data.get("hourly")
    units = data.get("hourly_units")
    if not isinstance(hourly, dict) or not isinstance(units, dict):
        return {"verdict": "FAIL", "error_class": "missing_hourly_schema"}
    times = hourly.get("time")
    time_ok = isinstance(times, list) and times == expected_times(day)
    offset_ok = data.get("utc_offset_seconds") == 0
    coverage = []
    for name, unit in UNITS.items():
        values = hourly.get(name)
        present = isinstance(values, list)
        values = values if present else []
        nulls = sum(v is None for v in values)
        valid = sum(valid_value(name, v) for v in values if v is not None)
        unit_ok = units.get(name) == unit
        coverage.append({"variable": name, "present": present, "count": len(values),
                         "valid": valid, "null": nulls,
                         "invalid": len(values) - nulls - valid,
                         "missing_slots": max(0, 168 - len(values)),
                         "unit": units.get(name) if unit_ok else "UNEXPECTED_OR_MISSING",
                         "unit_ok": unit_ok})
    complete = all(c["present"] and c["count"] == c["valid"] == 168 and c["unit_ok"] for c in coverage)
    return {"verdict": "PASS" if complete and time_ok and offset_ok else "PARTIAL",
            "time_count": len(times) if isinstance(times, list) else 0,
            "exact_168_utc_hour_window": time_ok, "utc_offset_zero": offset_ok,
            "coverage": coverage,
            "returned_location_metadata_present": all(isinstance(data.get(k), (int, float)) for k in ("latitude", "longitude")),
            "returned_elevation_metadata_present": isinstance(data.get("elevation"), (int, float)),
            "model_run": "UNKNOWN", "model_freshness": "UNKNOWN"}


def load_point(path):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != EXPECTED_HASH:
        raise ValueError("input_hash")
    rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
    if len(rows) != 10 or {r["point_id"] for r in rows} != {f"FB-{i:02}" for i in range(1, 11)}:
        raise ValueError("input_ids")
    row = next(r for r in rows if r["point_id"] == "FB-07")
    lat, lon = float(row["lat"]), float(row["lon"])
    if not math.isfinite(lat) or not math.isfinite(lon) or not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("input_range")
    return lat, lon


def read_limited(response):
    chunks, size = [], 0
    while True:
        chunk = response.read(min(65536, LIMIT + 1 - size))
        if not chunk:
            break
        size += len(chunk)
        if size > LIMIT:
            raise ValueError("response_size")
        chunks.append(chunk)
    return b"".join(chunks)


def run(path, live=False, opener=None):
    result = {"point_id": "FB-07", "host_path": HOST, "calls": 0,
              "mode": "public_evaluation", "raw_retained": False}
    try:
        lat, lon = load_point(path)
    except Exception:
        return dict(result, verdict="BLOCKED", error_class="input_validation")
    if not live:
        return dict(result, verdict="DRY_RUN", input_valid=True, variables=len(UNITS))
    started = datetime.now(timezone.utc)
    params = {"latitude": lat, "longitude": lon, "hourly": ",".join(UNITS),
              "timezone": "GMT", "timeformat": "iso8601", "past_days": 4,
              "forecast_days": 3, "temperature_unit": "celsius",
              "wind_speed_unit": "ms", "precipitation_unit": "mm"}
    request = urllib.request.Request(HOST + "?" + urllib.parse.urlencode(params))
    transport = opener or urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    result.update(calls=1, requested_at_utc=started.isoformat())
    try:
        with transport.open(request, timeout=30) as response:
            result["http_status"] = response.status
            raw = read_limited(response)
        if result["http_status"] != 200:
            return dict(result, verdict="FAIL", error_class="http_status")
        result["response_sha256"] = hashlib.sha256(raw).hexdigest()
        data = json.loads(raw)
        result.update(analyze(data, started))
        # Compare grid metadata in memory, never report coordinates or differences.
        if result.get("returned_location_metadata_present"):
            result["grid_difference_checked"] = True
            result["grid_location_differs_from_input"] = (data["latitude"], data["longitude"]) != (lat, lon)
        ended = datetime.now(timezone.utc)
        result["fetched_at_utc"] = ended.isoformat()
        result["utc_day_changed"] = started.date() != ended.date()
    except urllib.error.HTTPError as exc:
        result.update(verdict="FAIL", error_class="http_error", http_status=exc.code)
    except Exception as exc:
        result.update(verdict="FAIL", error_class="network_timeout_or_analysis" if not isinstance(exc, ValueError) else "response_validation")
    return result


def self_test():
    day = datetime(2026, 1, 10, tzinfo=timezone.utc)
    good = {"utc_offset_seconds": 0, "hourly": {"time": expected_times(day)}, "hourly_units": dict(UNITS)}
    for name in UNITS:
        good["hourly"][name] = [0] * 168
    assert analyze(good, day)["verdict"] == "PASS"
    good["hourly"]["visibility"][0] = None
    assert analyze(good, day)["verdict"] == "PARTIAL"
    good["hourly"]["visibility"][0] = -1
    assert analyze(good, day)["coverage"][3]["invalid"] == 1
    good["hourly"]["visibility"][0] = 0
    good["hourly_units"]["rain"] = "inch"
    assert analyze(good, day)["verdict"] == "PARTIAL"
    good["hourly_units"]["rain"] = "mm"
    good["hourly"]["time"][1] = good["hourly"]["time"][0]
    assert not analyze(good, day)["exact_168_utc_hour_window"]
    assert analyze({}, day)["verdict"] == "FAIL"
    assert NoRedirect().redirect_request(None, None, 302, "", {}, "https://example.com") is None
    class Oversized:
        def read(self, n):
            return b"x" * n
    try:
        read_limited(Oversized())
        raise AssertionError("size cap not enforced")
    except ValueError:
        pass
    assert run("nonexistent-private-input", True)["calls"] == 0
    return {"offline_checks": "PASS", "network_calls": 0}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input")
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    try:
        output = self_test() if args.self_test else run(args.input, args.live)
        print(json.dumps(output, ensure_ascii=True))
    except Exception:
        print(json.dumps({"verdict": "FAIL", "error_class": "local_check"}))
        raise SystemExit(1)
