from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import (
    DocumentType,
    Fair,
    FairPricing,
    PartnershipOffer,
    ProgramEvent,
    Site,
    Stand,
    SurveyQuestion,
    Zone,
)
from app.services.demo_cover import COVER_CREDIT
from app.services.demo_data import FAIR_SLUG, seed_demo


def test_seed_loads_the_reference_data_once(db: Session) -> None:
    assert seed_demo(db) is True
    assert seed_demo(db) is False

    fair = db.scalars(select(Fair).where(Fair.slug == FAIR_SLUG)).one()
    pricing = db.scalars(select(FairPricing).where(FairPricing.fair_id == fair.id)).one()
    assert (pricing.base_fee, pricing.base_meters, pricing.extra_meter_fee) == (
        Decimal(50),
        Decimal(3),
        Decimal(10),
    )
    assert pricing.electricity_fee == 0
    assert set(db.scalars(select(Site.name).where(Site.fair_id == fair.id))) == {
        "VEZZANI",
        "PADULA",
    }
    assert sorted(db.scalars(select(PartnershipOffer.price))) == [50, 100, 200, 250, 300]
    assert set(db.scalars(select(DocumentType.code))) == {"kbis", "rc_pro", "ffraac_declaration"}
    # Template questions plus their copy in the fair's survey.
    assert db.scalar(select(func.count()).select_from(SurveyQuestion)) == 16
    assert (db.scalar(select(func.count()).select_from(Zone)) or 0) >= 10
    assert (db.scalar(select(func.count()).select_from(Stand)) or 0) >= 10
    assert (db.scalar(select(func.count()).select_from(ProgramEvent)) or 0) >= 5
    # The demo fair shows a free photo, always with its credit.
    assert fair.cover_image_path is not None
    assert (get_settings().upload_dir / fair.cover_image_path).is_file()
    assert fair.cover_image_credit == COVER_CREDIT
