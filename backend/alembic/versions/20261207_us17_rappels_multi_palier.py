"""Autorise les rappels d'échéance à plusieurs paliers."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261207_us17_paliers"
down_revision: str | None = "20261206_us17"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("notification_envoyee") as batch:
        batch.drop_constraint("uq_notification_echeance", type_="unique")
        batch.add_column(
            sa.Column("palier_jours", sa.Integer(), server_default="60", nullable=False)
        )
        batch.create_unique_constraint(
            "uq_notification_echeance_palier",
            ["convention_id", "echeance", "destinataire_id", "palier_jours"],
        )


def downgrade() -> None:
    # L'ancien schéma ne permettait qu'une ligne par échéance et responsable.
    op.execute(
        """DELETE FROM notification_envoyee
        WHERE id NOT IN (
            SELECT MIN(id) FROM notification_envoyee
            GROUP BY convention_id, echeance, destinataire_id
        )"""
    )
    with op.batch_alter_table("notification_envoyee") as batch:
        batch.drop_constraint("uq_notification_echeance_palier", type_="unique")
        batch.drop_column("palier_jours")
        batch.create_unique_constraint(
            "uq_notification_echeance", ["convention_id", "echeance", "destinataire_id"]
        )
