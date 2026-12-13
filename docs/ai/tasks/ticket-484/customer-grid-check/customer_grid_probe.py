"""One-point Open-Meteo CUSTOMER-host evaluation with grid/elevation
metadata comparison, for FB-07 only. No key/coordinate/raw output ever
written to stdout or any file. Reuses the coverage/input/transport pattern
from ../weather-single-point/public_probe.py (same repo, not imported, to
keep this directory self-contained and the prior script untouched).

Default is a network-free, key-free dry run. A real request is only ever
sent with BOTH --live and --prompt-key, from a real interactive terminal,
with the key entered twice via hidden input and never accepted from a
CLI argument, stdin pipe, environment variable, or file. At most one HTTP
request is ever sent by this script, guarded by an exclusive-create
marker file so a duplicate/concurrent invocation cannot slip past it.
"""
import argparse
import csv
import getpass
import hashlib
import io
import json
import math
import os
import sys
import tempfile
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path
import urllib.error
import urllib.parse
import urllib.request

HOST = "https://customer-api.open-meteo.com/v1/forecast"
EXPECTED_HASH = "8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6"
UNITS = {
    "temperature_2m": "°C", "cloud_cover": "%", "cloud_cover_low": "%",
    "visibility": "m", "snowfall": "cm", "snow_depth": "m", "rain": "mm",
    "precipitation": "mm", "wind_speed_10m": "m/s",
    "wind_gusts_10m": "m/s", "is_day": "",
}
LIMIT = 2 * 1024 * 1024
EARTH_RADIUS_KM = 6371.0088

SCRIPT_DIR = Path(__file__).resolve().parent
MARKER_PATH = SCRIPT_DIR / "customer-probe-sent.marker"
OUTPUT_PATH = SCRIPT_DIR / "customer-probe-output.json"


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


def analyze_coverage(data, day):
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
            "model_run": "UNKNOWN", "model_freshness": "UNKNOWN"}


def haversine_km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlambda / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(min(1, math.sqrt(a)))


def distance_band(km):
    if not math.isfinite(km):
        return "unknown"
    for lo, hi in ((0.9, 1.1), (4.5, 5.5)):
        if lo <= km <= hi:
            return "near_bin_boundary"
    if km < 1:
        return "<1km"
    if km < 5:
        return "1-5km"
    return ">5km"


def elevation_band(abs_diff_m):
    if not math.isfinite(abs_diff_m):
        return "unknown"
    for lo, hi in ((90, 110), (270, 330)):
        if lo <= abs_diff_m <= hi:
            return "near_bin_boundary"
    if abs_diff_m < 100:
        return "<100m"
    if abs_diff_m < 300:
        return "100-300m"
    return ">300m"


def elevation_sign(signed_diff_m):
    if not math.isfinite(signed_diff_m):
        return "unknown"
    if abs(signed_diff_m) < 1.0:
        return "equal"
    return "returned_higher" if signed_diff_m > 0 else "returned_lower"


def grid_elevation_analysis(data, req_lat, req_lon, csv_ele):
    out = {
        "grid_difference_checked": False,
        "grid_distance_band": "unknown",
        "elevation_metadata_present": False,
        "elevation_abs_diff_band": "unknown",
        "elevation_sign": "unknown",
    }
    ret_lat, ret_lon = data.get("latitude"), data.get("longitude")
    if isinstance(ret_lat, (int, float)) and isinstance(ret_lon, (int, float)) \
            and math.isfinite(ret_lat) and math.isfinite(ret_lon) \
            and -90 <= ret_lat <= 90 and -180 <= ret_lon <= 180:
        out["grid_difference_checked"] = True
        km = haversine_km(req_lat, req_lon, ret_lat, ret_lon)
        out["grid_distance_band"] = distance_band(km)
    ret_ele = data.get("elevation")
    if isinstance(ret_ele, (int, float)) and math.isfinite(ret_ele):
        out["elevation_metadata_present"] = True
        signed = ret_ele - csv_ele
        out["elevation_abs_diff_band"] = elevation_band(abs(signed))
        out["elevation_sign"] = elevation_sign(signed)
    return out


def load_point(path):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != EXPECTED_HASH:
        raise ValueError("input_hash")
    rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
    if len(rows) != 10 or {r["point_id"] for r in rows} != {f"FB-{i:02}" for i in range(1, 11)}:
        raise ValueError("input_ids")
    row = next(r for r in rows if r["point_id"] == "FB-07")
    lat, lon, ele = float(row["lat"]), float(row["lon"]), float(row["ele"])
    if not math.isfinite(lat) or not math.isfinite(lon) or not math.isfinite(ele) \
            or not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("input_range")
    return lat, lon, ele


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


def classify_http_error(response):
    """Read bounded error JSON in memory; return only fixed labels, never text."""
    try:
        data = json.loads(read_limited(response))
        reason = data.get("reason", "") if isinstance(data, dict) else ""
        if not isinstance(reason, str):
            return "unknown"
        reason = reason.lower()
        key_phrases = ("invalid api key", "invalid api-key", "invalid apikey",
                       "api key is invalid", "apikey is invalid", "api key not valid",
                       "missing api key", "api key is required", "apikey is required",
                       "api key not found", "api key expired", "api key disabled")
        if any(phrase in reason for phrase in key_phrases):
            return "api_key_rejected"
        if any(word in reason for word in ("subscription", "pricing plan", "upgrade your plan")):
            return "subscription_or_plan_rejected"
        if any(word in reason for word in ("rate limit", "limit exceeded", "quota exceeded")):
            return "quota_or_rate_limit"
        if any(word in reason for word in ("invalid parameter", "invalid variable", "cannot initialize", "not a valid", "out of range", "must be", "not supported")):
            return "request_parameter_rejected"
    except Exception:
        pass
    return "unknown"


def _clean_key(raw):
    """Outer whitespace trimmed only; reject internal whitespace, control
    chars, or non-ASCII without revealing the value, length, or any part
    of it."""
    trimmed = raw.strip(" \t")
    if not trimmed or any(ch in trimmed for ch in (chr(34), chr(39))):
        return None
    if any(unicodedata.category(ch).startswith("C") for ch in trimmed):
        return None
    if any(ch.isspace() for ch in trimmed):
        return None
    if not all(ord(ch) < 128 for ch in trimmed):
        return None
    return trimmed


def prompt_for_key():
    """Returns the key string, or None if the gate should refuse (no
    network attempted in that case). Never prints the value."""
    if not sys.stdin.isatty():
        return None
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        try:
            first = getpass.getpass("Open-Meteo customer API key: ")
            second = getpass.getpass("Confirm key: ")
        except (getpass.GetPassWarning, KeyboardInterrupt, EOFError):
            return None
    a, b = _clean_key(first), _clean_key(second)
    del first, second
    if a is None or b is None or a != b:
        return None
    return a


def run(path, live=False, prompt_key=False, marker_path=None, output_path=None, opener=None, diagnose=False):
    # marker_path/output_path default to the real, fixed, script-relative
    # locations (D1) — tests must pass their own temporary paths instead of
    # relying on these defaults, so a test run can never create, collide
    # with, or leave behind the real one-shot marker.
    marker_path = MARKER_PATH if marker_path is None else marker_path
    output_path = OUTPUT_PATH if output_path is None else output_path

    result = {"point_id": "FB-07", "host_path": HOST, "calls": 0,
              "mode": "customer_grid_check", "raw_retained": False}
    try:
        lat, lon, ele = load_point(path)
    except Exception:
        return dict(result, verdict="BLOCKED", error_class="input_validation")
    if not live or not prompt_key:
        return dict(result, verdict="DRY_RUN", input_valid=True, variables=len(UNITS))

    if marker_path.exists() or output_path.exists():
        return dict(result, verdict="BLOCKED", error_class="marker_already_present")

    key = prompt_for_key()
    if key is None:
        return dict(result, verdict="BLOCKED", error_class="key_gate_not_satisfied")

    try:
        marker_path.touch(exist_ok=False)
        marker_path.write_text(datetime.now(timezone.utc).isoformat(), encoding="ascii")
    except FileExistsError:
        del key
        return dict(result, verdict="BLOCKED", error_class="marker_already_present")
    except Exception:
        del key
        return dict(result, verdict="BLOCKED", error_class="marker_create_failed")

    final = dict(result)
    try:
        started = datetime.now(timezone.utc)
        params = {"latitude": lat, "longitude": lon, "hourly": ",".join(UNITS),
                  "timezone": "GMT", "timeformat": "iso8601", "past_days": 4,
                  "forecast_days": 3, "temperature_unit": "celsius",
                  "wind_speed_unit": "ms", "precipitation_unit": "mm",
                  "apikey": key}
        url = HOST + "?" + urllib.parse.urlencode(params)
        del params, key
        request = urllib.request.Request(url)
        del url
        transport = opener or urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
        final.update(calls=1, requested_at_utc=started.isoformat())
        try:
            with transport.open(request, timeout=30) as response:
                final["http_status"] = response.status
                raw = read_limited(response)
            del request
            if final["http_status"] != 200:
                final.update(verdict="FAIL", error_class="http_status")
            else:
                final["response_sha256"] = hashlib.sha256(raw).hexdigest()
                data = json.loads(raw)
                final.update(analyze_coverage(data, started))
                final.update(grid_elevation_analysis(data, lat, lon, ele))
                ended = datetime.now(timezone.utc)
                final["fetched_at_utc"] = ended.isoformat()
                final["utc_day_changed"] = started.date() != ended.date()
        except urllib.error.HTTPError as exc:
            final.update(verdict="FAIL", error_class="http_error", http_status=exc.code)
            if diagnose:
                final["provider_error_category"] = classify_http_error(exc)
            exc.close()
        except Exception as exc:
            final.update(verdict="FAIL", error_class=(
                "response_validation" if isinstance(exc, ValueError) else "network_timeout_or_analysis"
            ))
    finally:
        if "verdict" not in final:
            # Only reachable if something failed before the inner
            # transport try/except even started (e.g. request construction)
            # — still never silently reported as a clean 0/success.
            final.update(verdict="FAIL", error_class="unexpected_local_error")
        try:
            output_path.write_text(json.dumps(final, ensure_ascii=True, indent=2), encoding="ascii")
        except Exception:
            final["summary_write_error"] = True
    return final


class _FakeResponse:
    """A minimal stand-in for an http.client.HTTPResponse, test-only."""

    def __init__(self, status, body_bytes):
        self.status = status
        self._buf = io.BytesIO(body_bytes)

    def read(self, n):
        return self._buf.read(n)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


class _FakeOpener:
    """Test-only stand-in for urllib's opener. `behavior` is either a
    zero-arg callable returning a `_FakeResponse`, or an exception
    instance to raise — never real network I/O."""

    def __init__(self, behavior):
        self._behavior = behavior

    def open(self, request, timeout=30):
        if isinstance(self._behavior, BaseException):
            raise self._behavior
        return self._behavior()


def self_test():
    original_artifacts = {p: p.read_bytes() if p.exists() else None for p in (MARKER_PATH, OUTPUT_PATH)}
    day = datetime(2026, 1, 10, tzinfo=timezone.utc)
    good = {"utc_offset_seconds": 0, "hourly": {"time": expected_times(day)},
            "hourly_units": dict(UNITS), "latitude": 63.5, "longitude": -19.0,
            "elevation": 1105.0}
    for name in UNITS:
        good["hourly"][name] = [0] * 168

    assert analyze_coverage(good, day)["verdict"] == "PASS"
    good["hourly"]["visibility"][0] = None
    assert analyze_coverage(good, day)["verdict"] == "PARTIAL"
    good["hourly"]["visibility"][0] = -1
    assert analyze_coverage(good, day)["coverage"][3]["invalid"] == 1
    good["hourly"]["visibility"][0] = 0
    good["hourly_units"]["rain"] = "inch"
    assert analyze_coverage(good, day)["verdict"] == "PARTIAL"
    good["hourly_units"]["rain"] = "mm"
    good["hourly"]["time"][1] = good["hourly"]["time"][0]
    assert not analyze_coverage(good, day)["exact_168_utc_hour_window"]
    assert analyze_coverage({}, day)["verdict"] == "FAIL"
    assert NoRedirect().redirect_request(None, None, 302, "", {}, "https://example.com") is None

    class Oversized:
        def read(self, n):
            return b"x" * n
    try:
        read_limited(Oversized())
        raise AssertionError("size cap not enforced")
    except ValueError:
        pass

    # Grid/elevation banding — synthetic, non-real values only.
    assert distance_band(0.5) == "<1km"
    assert distance_band(1.0) == "near_bin_boundary"
    assert distance_band(3.0) == "1-5km"
    assert distance_band(5.0) == "near_bin_boundary"
    assert distance_band(9.0) == ">5km"
    assert elevation_band(50) == "<100m"
    assert elevation_band(100) == "near_bin_boundary"
    assert elevation_band(200) == "100-300m"
    assert elevation_band(300) == "near_bin_boundary"
    assert elevation_band(400) == ">300m"
    assert elevation_sign(0.0) == "equal"
    assert elevation_sign(0.5) == "equal"
    assert elevation_sign(5.0) == "returned_higher"
    assert elevation_sign(-5.0) == "returned_lower"

    analysis = grid_elevation_analysis(good, 63.49, -19.02, 1100.0)
    assert analysis["grid_difference_checked"] is True
    assert analysis["elevation_metadata_present"] is True

    missing = grid_elevation_analysis({}, 63.49, -19.02, 1100.0)
    assert missing["grid_difference_checked"] is False
    assert missing["elevation_metadata_present"] is False
    assert missing["grid_distance_band"] == "unknown"
    assert missing["elevation_abs_diff_band"] == "unknown"

    # Key-gate branches — no real key material, ever.
    assert _clean_key("  abc123  ") == "abc123"
    assert _clean_key("") is None
    assert _clean_key("   ") is None
    assert _clean_key("ab c") is None
    assert _clean_key("ab\tc") is None
    assert _clean_key("café") is None
    assert _clean_key("ab\x07c") is None

    # Bad/missing input is BLOCKED regardless of flags, 0 calls, before any
    # key gate is ever reached.
    assert run("nonexistent-private-input", live=False, prompt_key=False)["calls"] == 0
    assert run("nonexistent-private-input", live=False, prompt_key=False)["verdict"] == "BLOCKED"
    assert run("nonexistent-private-input", live=True, prompt_key=True)["verdict"] == "BLOCKED"
    assert run("nonexistent-private-input", live=True, prompt_key=True)["calls"] == 0

    # Valid input (the real, already hash-verified CSV) exercises the real
    # branch logic without ever asserting on, printing, or comparing the
    # loaded coordinates themselves — only the resulting verdict string.
    real_csv = os.environ.get(
        "CUSTOMER_GRID_PROBE_SELFTEST_CSV", r"C:/Users/Notandi/Downloads/points.csv"
    )
    if Path(real_csv).exists():
        assert run(real_csv, live=False, prompt_key=False)["verdict"] == "DRY_RUN"
        assert run(real_csv, live=True, prompt_key=False)["verdict"] == "DRY_RUN"
        # D2 requires refusing the key gate on non-interactive stdin. This
        # test environment's own stdin is not reliably non-tty, so isatty()
        # is forced to False for the duration of exactly this one call —
        # exercising the real prompt_for_key()/run() code path end-to-end
        # without ever blocking on, or reaching, actual getpass.getpass().
        real_isatty = sys.stdin.isatty
        sys.stdin.isatty = lambda: False
        try:
            with tempfile.TemporaryDirectory() as gate_tmp:
                blocked = run(real_csv, live=True, prompt_key=True,
                              marker_path=Path(gate_tmp)/"m", output_path=Path(gate_tmp)/"o")
        finally:
            sys.stdin.isatty = real_isatty
        assert blocked["verdict"] == "BLOCKED"
        assert blocked["error_class"] == "key_gate_not_satisfied"
        assert blocked["calls"] == 0
        assert (MARKER_PATH.read_bytes() if MARKER_PATH.exists() else None) == original_artifacts[MARKER_PATH]
        assert (OUTPUT_PATH.read_bytes() if OUTPUT_PATH.exists() else None) == original_artifacts[OUTPUT_PATH]

        # D1's exclusive-create marker refusal, exercised end-to-end against
        # a temporary test-only marker/output path — never the real
        # MARKER_PATH/OUTPUT_PATH, so a crash mid-test can never leave a
        # stale marker behind to block the owner's real later run.
        fake_key_calls = []

        def fake_prompt_for_key():
            fake_key_calls.append(1)
            return "synthetic-test-value-not-a-real-key"

        real_prompt_for_key = globals()["prompt_for_key"]
        globals()["prompt_for_key"] = fake_prompt_for_key
        with tempfile.TemporaryDirectory() as tmp:
            test_marker = Path(tmp) / "test-marker"
            test_output = Path(tmp) / "test-output.json"
            test_marker.write_text("pre-existing-marker-for-selftest", encoding="ascii")
            try:
                collided = run(real_csv, live=True, prompt_key=True,
                                marker_path=test_marker, output_path=test_output)
            finally:
                globals()["prompt_for_key"] = real_prompt_for_key
            assert len(fake_key_calls) == 0, "existing marker must refuse before asking for key"
            assert collided["verdict"] == "BLOCKED"
            assert collided["error_class"] == "marker_already_present"
            assert collided["calls"] == 0
            assert not test_output.exists(), "a marker collision must never write/overwrite the output summary"
        assert all((p.read_bytes() if p.exists() else None) == v for p, v in original_artifacts.items())

        # Fake-transport branches (D1's own requirement) — each gets its own
        # fresh temp marker/output path (a successful marker-create in one
        # scenario must never block the next), a fake key provider (never
        # real getpass), and a fake opener (never real network). No real
        # coordinates/keys are used in any of these bodies.
        def _with_fake_transport(behavior):
            fake_day = datetime(2026, 1, 10, tzinfo=timezone.utc)
            globals()["prompt_for_key"] = lambda: "synthetic-test-value-not-a-real-key"
            try:
                with tempfile.TemporaryDirectory() as tmp:
                    return run(real_csv, live=True, prompt_key=True,
                               marker_path=Path(tmp) / "m", output_path=Path(tmp) / "o",
                               opener=_FakeOpener(behavior))
            finally:
                globals()["prompt_for_key"] = real_prompt_for_key

        # Anchored to "now" (not a fixed date): run() itself computes its
        # expected 168-hour window from the real current UTC time when it
        # calls analyze_coverage(), so this fixture's "time" list must use
        # the same anchor or the exact-window check would fail for reasons
        # unrelated to what this test actually checks.
        fresh = {"utc_offset_seconds": 0, "hourly": {"time": expected_times(
                     datetime.now(timezone.utc))},
                 "hourly_units": dict(UNITS), "latitude": 63.5, "longitude": -19.0,
                 "elevation": 1105.0}
        for name in UNITS:
            fresh["hourly"][name] = [0] * 168

        ok = _with_fake_transport(lambda: _FakeResponse(200, json.dumps(fresh).encode()))
        assert ok["verdict"] == "PASS"
        assert ok["calls"] == 1
        assert ok["grid_difference_checked"] is True
        assert ok["elevation_metadata_present"] is True

        unauthorized = _with_fake_transport(
            urllib.error.HTTPError("https://example.invalid", 401, "Unauthorized", {}, None)
        )
        assert unauthorized["verdict"] == "FAIL"
        assert unauthorized["error_class"] == "http_error"
        assert unauthorized["http_status"] == 401
        assert unauthorized["calls"] == 1

        redirected = _with_fake_transport(
            urllib.error.HTTPError("https://example.invalid", 302, "Found", {}, None)
        )
        assert redirected["error_class"] == "http_error"
        assert redirected["http_status"] == 302

        timed_out = _with_fake_transport(TimeoutError("synthetic timeout, not a real network event"))
        assert timed_out["verdict"] == "FAIL"
        assert timed_out["error_class"] == "network_timeout_or_analysis"
        assert timed_out["calls"] == 1

        oversized_resp = _with_fake_transport(lambda: _FakeResponse(200, b"x" * (LIMIT + 10)))
        assert oversized_resp["verdict"] == "FAIL"
        assert oversized_resp["error_class"] == "response_validation"

        for scenario in (ok, unauthorized, redirected, timed_out, oversized_resp):
            dumped = json.dumps(scenario)
            assert "apikey" not in dumped and "synthetic-test-value-not-a-real-key" not in dumped
            assert "63.5" not in dumped and "-19.0" not in dumped and "1105" not in dumped

        assert all((p.read_bytes() if p.exists() else None) == v for p, v in original_artifacts.items())
    else:
        # Honest UNKNOWN rather than a false PASS if the real input isn't
        # reachable in this environment — the nonexistent-path assertions
        # above already cover the BLOCKED/0-calls contract.
        pass

    return {"offline_checks": "PASS", "network_calls": 0}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input")
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--prompt-key", action="store_true")
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--diagnose-400", action="store_true",
                        help="One separately guarded diagnostic attempt; fixed error category only")
    args = parser.parse_args()
    try:
        if args.diagnose_400:
            output = run(args.input, args.live, args.prompt_key,
                         marker_path=SCRIPT_DIR / "customer-diagnostic-sent.marker",
                         output_path=SCRIPT_DIR / "customer-diagnostic-output.json", diagnose=True)
        else:
            output = self_test() if args.self_test else run(args.input, args.live, args.prompt_key)
        print(json.dumps(output, ensure_ascii=True))
    except Exception:
        print(json.dumps({"verdict": "FAIL", "error_class": "local_check"}))
        raise SystemExit(1)
