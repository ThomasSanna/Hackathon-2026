"""Cover photo of the demo fair: a free photo of the Vezzani wood fair, with its credit."""

import shutil
import uuid
from pathlib import Path

from app.core.config import get_settings
from app.models import Fair
from app.services.storage import Folder

# Pierre Bona, Wikimedia Commons, "Vezzani garde républicaine à la fête du bois 2016",
# resized (doc/maquette-ui-ux/README.md). The licence requires the credit next to the photo.
_PHOTO = Path(__file__).resolve().parent.parent / "demo_assets" / "vezzani-fete-du-bois-2016.jpg"
COVER_CREDIT = "Pierre Bona, CC BY-SA 4.0, Wikimedia Commons"


def seed_demo_cover(fair: Fair) -> bool:
    """Give the demo fair its cover photo once; never replaces a photo chosen by an organizer."""
    if fair.cover_image_path is not None:
        return False
    relative = Path(Folder.FAIR_COVERS.value) / f"{uuid.uuid4().hex}.jpg"
    target = get_settings().upload_dir / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(_PHOTO, target)
    fair.cover_image_path = relative.as_posix()
    fair.cover_image_credit = COVER_CREDIT
    return True
