"""Ajout des courriels utilisateurs et du journal US-17."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261206_us17"
down_revision: str | None = "b0ebc4ab32d3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("utilisateur") as batch:
        batch.add_column(sa.Column("courriel", sa.String(length=120), nullable=True))
    op.execute(
        "UPDATE utilisateur SET courriel = lower(identifiant) || '@example.test' "
        "WHERE courriel IS NULL"
    )
    with op.batch_alter_table("utilisateur") as batch:
        batch.alter_column("courriel", existing_type=sa.String(length=120), nullable=False)
        batch.create_unique_constraint("uq_utilisateur_courriel", ["courriel"])

    op.create_table(
        "notification_envoyee",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("convention_id", sa.Integer(), nullable=False),
        sa.Column("echeance", sa.Date(), nullable=False),
        sa.Column("destinataire_id", sa.Integer(), nullable=False),
        sa.Column("courriel_destinataire", sa.String(length=120), nullable=False),
        sa.Column("envoyee_le", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["convention_id"], ["convention.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["destinataire_id"], ["utilisateur.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "convention_id", "echeance", "destinataire_id", name="uq_notification_echeance"
        ),
    )


def downgrade() -> None:
    op.drop_table("notification_envoyee")
    with op.batch_alter_table("utilisateur") as batch:
        batch.drop_constraint("uq_utilisateur_courriel", type_="unique")
        batch.drop_column("courriel")
