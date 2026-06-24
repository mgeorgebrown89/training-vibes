#!/usr/bin/env python3
"""Add shoes to running activities in a date range that have no gear assigned."""

import random
import sys
import time

try:
    from garmin_auth import get_client
except ImportError:
    print("garmin_auth.py not found next to this script.")
    sys.exit(1)

client = get_client()

SHOES = [
    ("Light Blue Pegasus 41", "ece861252db7491ba446e331ff094eb2", 0.70),
    ("Red Stripes",           "10753d75bdbe4f989669065655eed737", 0.20),
    ("White/Blue Streakflys", "0ba6e5c63b574f329c0ffee5f4acc653", 0.10),
]

START_DATE = "2025-05-07"
END_DATE   = "2026-03-25"

# Fetch each shoe's dateBegin so we can skip ineligible ones per activity
print("Fetching shoe start dates...")
shoe_date_begin = {}
for name, uuid, _ in SHOES:
    try:
        detail = client.garth.request("GET", f"/gear-service/gear/{uuid}", api=True).json()
        shoe_date_begin[uuid] = (detail.get("dateBegin") or "")[:10]
        print(f"  {name}: starts {shoe_date_begin[uuid]}")
    except Exception as e:
        shoe_date_begin[uuid] = ""
        print(f"  {name}: could not fetch start date ({e}), will always include")


def pick_shoe(activity_date):
    """Pick a shoe whose dateBegin is on or before the activity date."""
    eligible = [
        (n, u, w) for n, u, w in SHOES
        if not shoe_date_begin[u] or shoe_date_begin[u] <= activity_date
    ]
    if not eligible:
        return None, None
    names  = [s[0] for s in eligible]
    uuids  = [s[1] for s in eligible]
    weights = [s[2] for s in eligible]
    chosen = random.choices(list(zip(names, uuids)), weights=weights)[0]
    return chosen


print(f"\nFetching running activities from {START_DATE} to {END_DATE}...")
activities = client.get_activities_by_date(START_DATE, END_DATE, "running")
if not activities:
    print("No running activities found.")
    sys.exit(0)

print(f"Found {len(activities)} running activity/activities. Checking for gear...\n")

to_update = []
for a in activities:
    aid  = a["activityId"]
    name = a.get("activityName", "(unnamed)")
    date = a.get("startTimeLocal", "?")[:10]
    try:
        gear = client.get_activity_gear(aid)
    except Exception as e:
        print(f"  WARN: could not fetch gear for {aid} ({name}): {e}")
        gear = []
    if gear:
        print(f"  SKIP  {date}  {name}  (already has gear)")
    else:
        shoe_name, shoe_uuid = pick_shoe(date)
        if not shoe_name:
            print(f"  SKIP  {date}  {name}  (no eligible shoe for this date)")
            continue
        to_update.append((aid, name, date, shoe_name, shoe_uuid))
        print(f"  QUEUE {date}  {name}  → {shoe_name}")

if not to_update:
    print("\nAll runs already have gear. Nothing to do.")
    sys.exit(0)

print(f"\nWill add shoes to {len(to_update)} run(s).")
confirm = input("Type 'yes' to confirm: ")
if confirm.strip().lower() != "yes":
    print("Aborted.")
    sys.exit(0)

success = 0
for aid, name, date, shoe_name, shoe_uuid in to_update:
    try:
        client.add_gear_to_activity(shoe_uuid, aid)
        print(f"  OK    {date}  {name}  → {shoe_name}")
        success += 1
        time.sleep(0.3)
    except Exception as e:
        print(f"  FAIL  {date}  {name}: {e}")

print(f"\nDone. Added gear to {success}/{len(to_update)} runs.")
