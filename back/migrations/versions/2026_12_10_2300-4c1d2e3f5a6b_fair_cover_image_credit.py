"""fair cover image credit

Revision ID: 4c1d2e3f5a6b
Revises: da95022a0eb6
Create Date: 2026-12-10 23:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "4c1d2e3f5a6b"
down_revision: str | Sequence[str] | None = "da95022a0eb6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("fairs", sa.Column("cover_image_credit", sa.String(length=200), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("fairs", "cover_image_credit")
