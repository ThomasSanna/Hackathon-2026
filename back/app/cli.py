"""Administration commands: python -m app.cli <command>."""

import argparse
import getpass
import sys

from pydantic import ValidationError
from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import get_session_factory
from app.models import User
from app.schemas.organization import UserCreate
from app.services.demo_data import seed_demo
from app.services.privacy import purge_expired_personal_data


def _read_password(from_stdin: bool) -> str:
    if from_stdin:
        return sys.stdin.readline().rstrip("\n")
    password = getpass.getpass("Password: ")
    if password != getpass.getpass("Repeat password: "):
        raise SystemExit("Passwords do not match.")
    return password


def create_admin(args: argparse.Namespace) -> None:
    try:
        body = UserCreate(
            email=args.email,
            full_name=args.full_name,
            password=_read_password(args.password_stdin),
            is_platform_admin=True,
        )
    except ValidationError as exc:
        # Never echo the values: the password would end up in the terminal or logs.
        problems = "; ".join(
            f"{'.'.join(map(str, error['loc']))}: {error['msg']}"
            for error in exc.errors(include_input=False, include_url=False)
        )
        raise SystemExit(f"Invalid input: {problems}") from exc
    with get_session_factory()() as db:
        if db.scalar(select(User.id).where(User.email == body.email)) is not None:
            raise SystemExit("A user with this email already exists.")
        db.add(
            User(
                **body.model_dump(exclude={"password"}), password_hash=hash_password(body.password)
            )
        )
        db.commit()
    print(f"Platform administrator created: {body.email}")


def seed(_: argparse.Namespace) -> None:
    with get_session_factory()() as db:
        created = seed_demo(db)
    print("Demo data created." if created else "Demo data already present: nothing changed.")


def purge(_: argparse.Namespace) -> None:
    with get_session_factory()() as db:
        report = purge_expired_personal_data(db)
    print(
        f"Bookings anonymized: {report.bookings_anonymized}. "
        f"Survey texts erased: {report.survey_texts_erased}."
    )


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    commands = parser.add_subparsers(required=True)

    admin = commands.add_parser("create-admin", help="Create a platform administrator.")
    admin.add_argument("--email", required=True)
    admin.add_argument("--full-name", required=True)
    admin.add_argument(
        "--password-stdin", action="store_true", help="Read the password from standard input."
    )
    admin.set_defaults(handler=create_admin)

    commands.add_parser(
        "seed-demo", help="Load public reference data for the A Leva 2027 fair."
    ).set_defaults(handler=seed)
    commands.add_parser(
        "purge-personal-data", help="Apply the retention periods (run daily)."
    ).set_defaults(handler=purge)

    args = parser.parse_args(argv)
    args.handler(args)


if __name__ == "__main__":
    main()
