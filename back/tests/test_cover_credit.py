from collections.abc import Callable

from fastapi.testclient import TestClient

from app.models import Fair, Organization, User
from tests.support import auth_header

API = "/api/v1"


def test_cover_credit_is_saved_and_shown_on_the_public_page(
    client: TestClient,
    make_organization: Callable[[str], Organization],
    make_user: Callable[..., User],
    make_fair: Callable[..., Fair],
) -> None:
    organization = make_organization("a-leva")
    headers = auth_header(make_user(organization=organization))
    fair = make_fair(organization, "festa")

    saved = client.patch(
        f"{API}/fairs/{fair.id}",
        headers=headers,
        json={"cover_image_credit": "  Pierre Bona, CC BY-SA 4.0  "},
    )
    public = client.get(f"{API}/public/fairs/festa").json()
    listed = client.get(f"{API}/public/fairs").json()
    cleared = client.patch(
        f"{API}/fairs/{fair.id}", headers=headers, json={"cover_image_credit": None}
    )

    assert saved.status_code == 200
    # Spaces around the credit are trimmed.
    assert saved.json()["cover_image_credit"] == "Pierre Bona, CC BY-SA 4.0"
    assert public["cover_image_credit"] == "Pierre Bona, CC BY-SA 4.0"
    assert [item["cover_image_credit"] for item in listed] == ["Pierre Bona, CC BY-SA 4.0"]
    assert cleared.json()["cover_image_credit"] is None


def test_cover_credit_is_limited_to_200_characters(
    client: TestClient,
    make_organization: Callable[[str], Organization],
    make_user: Callable[..., User],
    make_fair: Callable[..., Fair],
) -> None:
    organization = make_organization("a-leva")
    headers = auth_header(make_user(organization=organization))
    fair = make_fair(organization, "festa")

    response = client.patch(
        f"{API}/fairs/{fair.id}", headers=headers, json={"cover_image_credit": "x" * 201}
    )

    assert response.status_code == 422
