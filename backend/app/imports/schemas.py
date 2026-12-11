from enum import StrEnum

from pydantic import BaseModel, Field


class ChangeKind(StrEnum):
    ADDED = "added"
    UPDATED = "updated"
    REACTIVATED = "reactivated"
    DEACTIVATED = "deactivated"


class WordValues(BaseModel):
    word: str
    translation: str
    description: str | None


class RowChange(BaseModel):
    kind: ChangeKind
    excel_id: int
    before: WordValues | None = None
    after: WordValues | None = None


class ImportSummary(BaseModel):
    added: int = 0
    updated: int = 0
    unchanged: int = 0
    deactivated: int = 0
    reactivated: int = 0
    changes: list[RowChange] = Field(default_factory=list)
