import re
from collections.abc import Callable
from datetime import UTC, datetime

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Membership, Organization, User
from tests.support import PASSWORD, Mailbox, auth_header


def test_login_returns_a_token_that_opens_the_profile(
    client: TestClient,
    make_user: Callable[..., User],
    make_organization: Callable[[str], Organization],
) -> None:
    organization = make_organization("a-leva")
    user = make_user(organization=organization)

    login = client.post("/api/v1/auth/login", json={"email": user.email, "password": PASSWORD})
    me = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {login.json()['access_token']}"}
    )

    assert login.status_code == 200
    assert me.status_code == 200
    assert me.json()["email"] == user.email
    assert [o["slug"] for o in me.json()["organizations"]] == ["a-leva"]
    assert "password_hash" not in me.json()


def test_wrong_password_and_unknown_email_get_the_same_answer(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    user = make_user()

    wrong = client.post("/api/v1/auth/login", json={"email": user.email, "password": "nope"})
    unknown = client.post(
        "/api/v1/auth/login", json={"email": "nobody@example.com", "password": PASSWORD}
    )

    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json() == {"detail": "invalid_credentials"}


def test_deleted_account_loses_access_with_a_valid_token(
    client: TestClient, db: Session, make_user: Callable[..., User]
) -> None:
    user = make_user()
    headers = auth_header(user)
    user.deleted_at = datetime.now(UTC)
    db.commit()

    response = client.get("/api/v1/auth/me", headers=headers)

    assert response.status_code == 401
    assert response.json() == {"detail": "not_authenticated"}


def test_only_platform_admins_create_organizations(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    body = {"name": "Fiera", "slug": "fiera", "country": "IT", "default_locale": "it"}

    organizer = client.post("/api/v1/organizations", json=body, headers=auth_header(make_user()))
    admin = client.post(
        "/api/v1/organizations", json=body, headers=auth_header(make_user(admin=True))
    )

    assert organizer.status_code == 403
    assert admin.status_code == 201
    assert admin.json()["slug"] == "fiera"


def test_email_invitation_creates_the_account_once(
    client: TestClient,
    db: Session,
    mailbox: Mailbox,
    make_user: Callable[..., User],
    make_organization: Callable[[str], Organization],
) -> None:
    organization = make_organization("a-leva")
    inviter = make_user(organization=organization)

    created = client.post(
        f"/api/v1/organizations/{organization.id}/invitations",
        json={"email": "New.Organizer@Example.com"},
        headers=auth_header(inviter),
    )
    [text] = mailbox.texts_to("new.organizer@example.com")
    match = re.search(r"#token=([\w-]+)", text)
    assert match is not None
    token = match.group(1)
    accept = {"token": token, "full_name": "New Organizer", "password": PASSWORD, "consent": True}
    first = client.post("/api/v1/auth/invitations/accept", json=accept)
    second = client.post("/api/v1/auth/invitations/accept", json=accept)

    assert created.status_code == 201
    assert created.json()["link"].endswith(f"#token={token}")
    assert first.status_code == 200
    assert second.status_code == 422
    assert second.json()["detail"][0]["type"] == "invalid_or_expired"
    user = db.scalars(select(User).where(User.email == "new.organizer@example.com")).one()
    assert user.consent_at is not None
    assert db.scalars(
        select(Membership).where(
            Membership.user_id == user.id, Membership.organization_id == organization.id
        )
    ).one()


def test_invitation_cannot_take_over_an_existing_account(
    client: TestClient,
    make_user: Callable[..., User],
    make_organization: Callable[[str], Organization],
) -> None:
    organization = make_organization("a-leva")
    inviter = make_user(organization=organization)
    existing = make_user()
    link = client.post(
        f"/api/v1/organizations/{organization.id}/invitations",
        json={"phone": "+33612345678"},
        headers=auth_header(inviter),
    ).json()["link"]
    token = link.split("#token=")[1]

    response = client.post(
        "/api/v1/auth/invitations/accept",
        json={
            "token": token,
            "email": existing.email,
            "full_name": "Intruder",
            "password": PASSWORD,
            "consent": True,
        },
    )

    assert response.status_code == 409
    assert response.json() == {"detail": "account_exists_login_required"}


def test_organizer_cannot_invite_into_another_organization(
    client: TestClient,
    make_user: Callable[..., User],
    make_organization: Callable[[str], Organization],
) -> None:
    own = make_organization("a-leva")
    other = make_organization("other")

    response = client.post(
        f"/api/v1/organizations/{other.id}/invitations",
        json={"email": "someone@example.com"},
        headers=auth_header(make_user(organization=own)),
    )

    assert response.status_code == 404
