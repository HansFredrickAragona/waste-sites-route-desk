"""Create a reviewed v7 copy without overwriting source files or inferring drivers."""
from __future__ import annotations

import argparse
import json
from copy import deepcopy
from pathlib import Path

DAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
ROOT = Path(__file__).resolve().parents[3]


def label(value):
    return " ".join(str(value or "").split()).casefold()


def pickup_rows(item):
    for group in item.get("schedule", []):
        rows = group.get("pick-up", [])
        if isinstance(rows, dict):
            rows = [rows]
        yield from (row for row in rows if isinstance(row, dict))


def pickup_days(item):
    days = set()
    for row in pickup_rows(item):
        day = str(row.get("day") or "").strip()
        days.update(DAYS if label(day) == "everyday" else [day] if day in DAYS else [])
    return [day for day in DAYS if day in days]


def coordinate(item):
    try:
        lat, lng = float(item["latitude"]), float(item["longitude"])
        if -90 <= lat <= 90 and -180 <= lng <= 180:
            return round(lat, 6), round(lng, 6)
    except (KeyError, TypeError, ValueError):
        pass
    return None


def schedule_site(pin, barangay):
    result = deepcopy(pin)
    result.update({
        "site_name": pin.get("name", pin.get("site_name", "")),
        "barangay": barangay,
        "map_label": pin.get("name", pin.get("site_name", "")),
        "source_purok": pin.get("purok", ""),
        "google_maps_url": pin.get("googleMapsUrl", pin.get("location", {}).get("google_maps_url", "")),
        "Status": "Removed collection point" if label(pin.get("sourceStatus")) == "removed" else pin.get("statusType", "Unverified / For Checking"),
        "manual_override": True,
        "review_pin_id": pin.get("id"),
        "assignment_status": "Existing v6 barangay/day assignment; driver confirmation still required",
    })
    return result


def match_pin(original, pins):
    identity = original.get("review_pin_id") or original.get("id")
    name = label(original.get("site_name"))
    strategies = (
        lambda pin: bool(identity) and pin.get("id") == identity,
        lambda pin: bool(name) and any(label(value) == name for value in pin.get("sourceNames", [])),
        lambda pin: bool(name) and label(pin.get("name") or pin.get("site_name")) == name,
        lambda pin: coordinate(original) is not None and coordinate(original) == coordinate(pin),
    )
    for strategy in strategies:
        matches = [pin for pin in pins if strategy(pin)]
        if len(matches) == 1:
            return matches[0]
        if len(matches) > 1:
            return None
    return None


def build_v7(base, review, source_name):
    schedule = deepcopy(base)
    confirmed = [b for b in review["barangays"] if b.get("confirmed") is True]
    by_name = {label(b["name"]): b for b in confirmed}
    if len(by_name) != len(confirmed):
        raise ValueError("Duplicate confirmed barangay names")
    matched_keys = set()
    for driver in schedule:
        for entry in driver.get("schedule", []):
            area = entry.get("area", {})
            if not isinstance(area, dict):
                raise ValueError("Expected v6 nested area schema")
            for detail in area.get("details", []):
                for index, site in enumerate(detail.get("sites", [])):
                    original = site.get("original_schedule_site", site)
                    barangay = by_name.get(label(site.get("barangay") or detail.get("barangay")))
                    if not barangay:
                        continue
                    pin = match_pin(original, barangay.get("pins", []))
                    if pin is None:
                        continue
                    updated = deepcopy(site)
                    updated.update(schedule_site(pin, barangay["name"]))
                    updated["original_schedule_site"] = deepcopy(original)
                    updated["assignment_status"] = "Original route stop retained; corrected pin matched by identity"
                    detail["sites"][index] = updated
                    matched_keys.add((barangay["name"], pin.get("id")))
    snapshots = [{k: deepcopy(b.get(k, [] if k in ("pins", "firingLines", "puroks") else ""))
                  for k in ("id", "name", "puroks", "notes", "pins", "firingLines")} for b in confirmed]
    pending = [{"barangay": b["name"], "id": pin.get("id"), "name": pin.get("name", ""),
                "kind": "site", "reason": "No unique original route-stop identity; not assigned"}
               for b in confirmed for pin in b.get("pins", []) if (b["name"], pin.get("id")) not in matched_keys]
    update = {
        "source_file": source_name,
        "source_exported_at": review.get("exportedAt"),
        "confirmed_barangay_count": len(confirmed),
        "reviewed_site_count": sum(len(b.get("pins", [])) for b in confirmed),
        "assigned_unique_site_count": len(matched_keys),
        "reverification_barangays": [b["name"] for b in confirmed if label(b["name"]) == "irisan"],
        "assignment_policy": "Preserve every original driver/day/area/stop slot. Update only unique pin identity matches within that stop's barangay; unmatched pins stay unassigned.",
        "barangays": snapshots,
        "pending_assignments": pending,
    }
    return {"format": "baguio-driver-schedule", "version": "v7", "based_on": "v6",
            "schedule": schedule, "map_features": [], "cell_statuses": {},
            "confirmed_site_update": update}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--review", type=Path, required=True)
    parser.add_argument("--base", type=Path, default=ROOT / "locations/data/jsons/schedules/driver_schedule_v6.json")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    audit = args.output.with_suffix(".audit.json")
    if args.output.exists() or audit.exists():
        parser.error("Output already exists; choose a new versioned output path")
    result = build_v7(json.loads(args.base.read_text(encoding="utf-8-sig")),
                      json.loads(args.review.read_text(encoding="utf-8-sig")), args.review.name)
    result["version"] = args.output.stem.rsplit("_", 1)[-1]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    summary = {k: v for k, v in result["confirmed_site_update"].items() if k != "barangays"}
    audit.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "pending_assignments"}, ensure_ascii=False))
    print(f"Corrected pins without a unique original stop match (not assigned): {len(summary['pending_assignments'])}")
    print(f"Wrote {args.output} and {audit}")


if __name__ == "__main__":
    main()
