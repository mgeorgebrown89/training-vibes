#!/usr/bin/env python3
"""List all gear (shoes, etc.) from Garmin Connect."""

import json
import sys

try:
    from garmin_auth import get_client
except ImportError:
    print("garmin_auth.py not found next to this script.")
    sys.exit(1)

client = get_client()

profile = client.get_user_profile()
profile_pk = (
    profile.get("id")
    or (profile.get("userInfo") or {}).get("profileId")
    or profile.get("profileId")
)
if not profile_pk:
    print("Could not find profile ID. Raw profile response:")
    print(json.dumps(profile, indent=2))
    sys.exit(1)

gear_list = client.get_gear(profile_pk)

if not gear_list:
    print("No gear found.")
    sys.exit(0)

print(f"\nFound {len(gear_list)} gear item(s):\n")
for g in gear_list:
    uuid   = g.get("uuid") or "?"
    name   = g.get("displayName") or "(unnamed)"
    model  = g.get("customMakeModel") or g.get("gearModelName") or ""
    gtype  = g.get("gearTypeName") or "?"
    status = g.get("gearStatusName") or "?"
    print(f"  {name:<34}  {model:<30}  {gtype:<10}  {status:<10}  uuid={uuid}")
