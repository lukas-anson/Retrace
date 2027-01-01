from datetime import datetime
from typing import Literal

from sqlalchemy import ARRAY, JSON, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.closeness import Closeness, score_closeness
from app.db import Base
from app.llm.schemas import Approach, CodeState
from app.titles import find_title
from app.visualization_builds import is_building


class Attempt(Base):
    __tablename__ = "attempts"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(Text)
    test_input: Mapped[str] = mapped_column(Text)
    expected: Mapped[str] = mapped_column(Text)
    actual: Mapped[str | None] = mapped_column(Text)
    error: Mapped[str | None] = mapped_column(Text)
    analysis: Mapped[str | None] = mapped_column(Text)
    mistake_type: Mapped[str | None] = mapped_column(Text)
    approach: Mapped[str | None] = mapped_column(Text)
    code_state: Mapped[str | None] = mapped_column(Text)
    hints: Mapped[list[str] | None] = mapped_column(ARRAY(Text))
    opened_level: Mapped[int] = mapped_column(server_default="0")
    # JSON rather than JSONB, which would reorder the variables. Deferred because a
    # recording can be large, and most requests don't need it.
    recording: Mapped[dict | None] = mapped_column(JSON, deferred=True)
    plan: Mapped[dict | None] = mapped_column(JSON, deferred=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    messages: Mapped[list["Message"]] = relationship(order_by="Message.id")

    @property
    def title(self) -> str:
        return find_title(self.code)

    @property
    def closeness(self) -> Closeness | None:
        if self.approach is None or self.code_state is None:
            return None
        return score_closeness(Approach(self.approach), CodeState(self.code_state))

    @property
    def visualization_status(self) -> Literal["none", "building", "ready"]:
        if self.plan is not None:
            return "ready"
        return "building" if is_building(self.id) else "none"

    @property
    def opened_hints(self) -> list[str]:
        return (self.hints or [])[: self.opened_level]


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    attempt_id: Mapped[int] = mapped_column(ForeignKey("attempts.id"), index=True)
    role: Mapped[str] = mapped_column(Text)
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
