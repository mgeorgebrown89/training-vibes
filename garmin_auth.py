"""Shared Garmin login helper with session token caching."""

import getpass
import os
from pathlib import Path

TOKENSTORE = Path.home() / ".garth"


def _load_env():
    env = Path(__file__).parent / ".env"
    if env.exists():
        for line in env.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, _, v = line.partition("=")
                os.environ.setdefault(k.strip(), v.strip())


def get_client():
    from garminconnect import Garmin

    _load_env()

    email = (
        os.environ.get("GARMIN_EMAIL")
        or os.environ.get("VITE_GARMIN_EMAIL")
        or input("Garmin email: ")
    )
    password = (
        os.environ.get("GARMIN_PASSWORD")
        or os.environ.get("VITE_GARMIN_PASSWORD")
        or getpass.getpass("Garmin password: ")
    )

    client = Garmin(email, password, prompt_mfa=lambda: input("MFA code: "))
    # tokenstore= tells login() to load cached tokens first and save after fresh login
    client.login(tokenstore=str(TOKENSTORE))
    return client
