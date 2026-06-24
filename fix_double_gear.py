#!/usr/bin/env python3
"""Remove Light Blue Pegasus 41 from runs that now have two shoes assigned."""

import sys
import time

try:
    from garmin_auth import get_client
except ImportError:
    print("garmin_auth.py not found next to this script.")
    sys.exit(1)

client = get_client()

LIGHT_BLUE_UUID = "ece861252db7491ba446e331ff094eb2"
START_DATE = "2025-08-05"
END_DATE   = "2026-03-25"

print(f"Fetching running activities from {START_DATE} to {END_DATE}...")
activities = client.get_activities_by_date(START_DATE, END_DATE, "running")

to_fix = []
for a in activities:
    aid  = a["activityId"]
    name = a.get("activityName", "(unnamed)")
    date = a.get("startTimeLocal", "?")[:10]
    try:
        gear = client.get_activity_gear(aid) or []
    except Exception as e:
        print(f"  WARN: {date} {name}: {e}")
        continue
    uuids = [g.get("uuid") for g in gear]
    if LIGHT_BLUE_UUID in uuids and len(uuids) > 1:
        to_fix.append((aid, name, date))
        print(f"  DOUBLE  {date}  {name}  ({len(uuids)} shoes)")

if not to_fix:
    print("No runs with double gear found.")
    sys.exit(0)

print(f"\nWill remove Light Blue Pegasus 41 from {len(to_fix)} run(s).")
confirm = input("Type 'yes' to confirm: ")
if confirm.strip().lower() != "yes":
    print("Aborted.")
    sys.exit(0)

success = 0
for aid, name, date in to_fix:
    try:
        client.remove_gear_from_activity(LIGHT_BLUE_UUID, aid)
        print(f"  OK  {date}  {name}")
        success += 1
        time.sleep(0.3)
    except Exception as e:
        print(f"  FAIL  {date}  {name}: {e}")

print(f"\nDone. Fixed {success}/{len(to_fix)} runs.")
