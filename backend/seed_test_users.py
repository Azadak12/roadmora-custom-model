"""
Creates the two demo accounts used for the teacher/evaluator demo.

Run this yourself:
    cd backend
    .venv/bin/python seed_test_users.py

Requires SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SEED_USER_PASSWORD in
backend/.env (.env is gitignored). Safe to re-run: creates missing accounts
and resets existing demo accounts to SEED_USER_PASSWORD.
"""

import os

from dotenv import load_dotenv

load_dotenv()

from supabase_client import supabase

PASSWORD = os.environ["SEED_USER_PASSWORD"]

ACCOUNTS = [
    {"email": "teacher.user@roadmora.test", "password": PASSWORD, "full_name": "Teacher (User)"},
    {"email": "admin@roadmora.test", "password": PASSWORD, "full_name": "Teacher (Admin)"},
]


def main():
    existing = {}
    page = 1
    while True:
        users = supabase.auth.admin.list_users(page=page, per_page=200)
        for user in users:
            if user.email:
                existing[user.email.lower()] = user
        if len(users) < 200:
            break
        page += 1

    for acct in ACCOUNTS:
        user = existing.get(acct["email"].lower())
        attributes = {
            "password": acct["password"],
            "email_confirm": True,
            "user_metadata": {"full_name": acct["full_name"]},
        }
        if user:
            supabase.auth.admin.update_user_by_id(user.id, attributes)
            print(f"updated demo account: {acct['email']}")
            continue

        supabase.auth.admin.create_user({"email": acct["email"], **attributes})
        print(f"created: {acct['email']}")


if __name__ == "__main__":
    main()
