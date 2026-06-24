#!/usr/bin/env python3
"""Delete all planned workouts (not completed activities) from Garmin Connect."""

import sys
import time

try:
    from garmin_auth import get_client
except ImportError:
    print("garmin_auth.py not found next to this script.")
    sys.exit(1)

client = get_client()

# Fetch all workouts in batches
workouts = []
batch_size = 100
start = 0
while True:
    batch = client.get_workouts(start, batch_size)
    if not batch:
        break
    workouts.extend(batch)
    if len(batch) < batch_size:
        break
    start += batch_size

if not workouts:
    print("No workouts found.")
    sys.exit(0)

print(f"\nFound {len(workouts)} workout(s):")
for w in workouts:
    print(f"  {w['workoutId']:>12}  {w.get('workoutName', '(unnamed)')}")

print(f"\nThis will permanently delete all {len(workouts)} workouts.")
confirm = input("Type 'yes' to confirm: ")
if confirm.strip().lower() != "yes":
    print("Aborted.")
    sys.exit(0)

deleted = 0
for w in workouts:
    wid = w["workoutId"]
    name = w.get("workoutName", "(unnamed)")
    try:
        client.delete_workout(wid)
        print(f"  Deleted {wid}  {name}")
        deleted += 1
        time.sleep(0.3)
    except Exception as e:
        print(f"  FAILED  {wid}  {name}: {e}")

print(f"\nDone. Deleted {deleted}/{len(workouts)} workouts.")
