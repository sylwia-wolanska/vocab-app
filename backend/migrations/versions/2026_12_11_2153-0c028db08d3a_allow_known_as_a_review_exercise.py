"""allow known as a review exercise

Revision ID: 0c028db08d3a
Revises: 0a6ac5129d38
Create Date: 2026-12-11 21:53:46.157032

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0c028db08d3a"
down_revision: str | Sequence[str] | None = "0a6ac5129d38"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint(op.f("ck_reviews_exercise"), "reviews", type_="check")
    op.create_check_constraint(
        op.f("ck_reviews_exercise"),
        "reviews",
        "exercise IN ('choose_word', 'choose_translation', 'type_word', 'known')",
    )


def downgrade() -> None:
    op.execute("DELETE FROM reviews WHERE exercise = 'known'")
    op.drop_constraint(op.f("ck_reviews_exercise"), "reviews", type_="check")
    op.create_check_constraint(
        op.f("ck_reviews_exercise"),
        "reviews",
        "exercise IN ('choose_word', 'choose_translation', 'type_word')",
    )
