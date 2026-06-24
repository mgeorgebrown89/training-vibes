#!/usr/bin/env python3
"""Reassign ~54.3 miles of Light Blue Pegasus 41 runs to White/Blue Streakflys and Red Stripes."""

import random
import sys
import time

try:
    from garmin_auth import get_client
except ImportError:
    print("garmin_auth.py not found next to this script.")
    sys.exit(1)

client = get_client()

LIGHT_BLUE_UUID   = "ece861252db7491ba446e331ff094eb2"
REPLACEMENT_SHOES = [
    ("White/Blue Streakflys", "0ba6e5c63b574f329c0ffee5f4acc653"),
    ("Red Stripes",           "10753d75bdbe4f989669065655eed737"),
]

TARGET_MILES = 54.3
TARGET_METERS = TARGET_MILES * 1609.34
START_DATE = "2025-08-05"
END_DATE   = "2026-03-25"

print(f"Fetching running activities from {START_DATE} to {END_DATE}...")
activities = client.get_activities_by_date(START_DATE, END_DATE, "running")
if not activities:
    print("No running activities found.")
    sys.exit(0)

print(f"Found {len(activities)} activities. Checking for Light Blue Pegasus 41...\n")

light_blue_runs = []
for a in activities:
    aid      = a["activityId"]
    name     = a.get("activityName", "(unnamed)")
    date     = a.get("startTimeLocal", "?")[:10]
    distance = a.get("distance") or 0
    miles    = distance / 1609.34
    try:
        gear = client.get_activity_gear(aid)
    except Exception as e:
        print(f"  WARN: could not fetch gear for {aid}: {e}")
        continue
    has_light_blue = any(g.get("uuid") == LIGHT_BLUE_UUID for g in (gear or []))
    if has_light_blue:
        light_blue_runs.append((aid, name, date, distance, miles))
        print(f"  FOUND  {date}  {name}  {miles:.2f} mi")

if not light_blue_runs:
    print("No runs found with Light Blue Pegasus 41 in that range.")
    sys.exit(0)

total_available = sum(r[4] for r in light_blue_runs)
print(f"\nFound {len(light_blue_runs)} runs totaling {total_available:.2f} mi with Light Blue.")
print(f"Target: {TARGET_MILES} mi\n")

# Randomly pick runs until we hit the target mileage
random.shuffle(light_blue_runs)
selected = []
accumulated = 0.0
for run in light_blue_runs:
    if accumulated >= TARGET_METERS:
        break
    selected.append(run)
    accumulated += run[3]

accumulated_miles = accumulated / 1609.34
print(f"Selected {len(selected)} runs totaling {accumulated_miles:.2f} mi:\n")
assignments = []
for run in selected:
    aid, name, date, distance, miles = run
    shoe_name, shoe_uuid = random.choice(REPLACEMENT_SHOES)
    assignments.append((aid, name, date, miles, shoe_name, shoe_uuid))
    print(f"  {date}  {name}  {miles:.2f} mi  → {shoe_name}")

print(f"\nWill remove Light Blue Pegasus 41 and assign replacement shoes for {len(selected)} run(s).")
confirm = input("Type 'yes' to confirm: ")
if confirm.strip().lower() != "yes":
    print("Aborted.")
    sys.exit(0)

success = 0
for aid, name, date, miles, shoe_name, shoe_uuid in assignments:
    try:
        client.remove_gear_from_activity(LIGHT_BLUE_UUID, aid)
    except Exception as e:
        print(f"  WARN  {date}  {name}: could not remove Light Blue ({e})")
    try:
        client.add_gear_to_activity(shoe_uuid, aid)
        print(f"  OK    {date}  {name}  {miles:.2f} mi  → {shoe_name}")
        success += 1
    except Exception as e:
        print(f"  FAIL  {date}  {name}: {e}")
    time.sleep(0.3)

print(f"\nDone. Reassigned {success}/{len(selected)} runs ({accumulated_miles:.2f} mi total).")
