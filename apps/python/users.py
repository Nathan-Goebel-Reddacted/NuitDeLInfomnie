import re
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, field_validator, model_validator
from sqlalchemy import text
from sqlalchemy.engine import RowMapping
from sqlalchemy.exc import IntegrityError

from auth import AuthenticatedUser, CurrentUser, is_admin, require_admin
from db import engine

router = APIRouter(prefix="/users", tags=["users"])
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class UserProfile(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    birthday: date | None
    phone: str | None


class UserProfileUpdate(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    email: str | None = Field(default=None, min_length=3, max_length=255)
    birthday: date | None = None
    phone: str | None = Field(default=None, max_length=30)

    @field_validator("first_name", "last_name", "phone", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        if value is not None and not EMAIL_PATTERN.fullmatch(value):
            raise ValueError("Adresse e-mail invalide.")
        return value

    @model_validator(mode="after")
    def validate_patch(self) -> "UserProfileUpdate":
        if not self.model_fields_set:
            raise ValueError("Au moins un champ doit être renseigné.")
        if any(
            getattr(self, field) is None
            for field in ("first_name", "last_name", "email")
            if field in self.model_fields_set
        ):
            raise ValueError("Le prénom, le nom et l'adresse e-mail ne peuvent pas être vides.")
        return self


def _profile(row: RowMapping) -> UserProfile:
    return UserProfile(
        id=int(row["id"]),
        first_name=str(row["first_name"]),
        last_name=str(row["last_name"]),
        email=str(row["email"]),
        birthday=row["birthday"],
        phone=row["phone"],
    )


def _ensure_owner_or_admin(user_id: int, user: AuthenticatedUser) -> None:
    if user.id != user_id and not is_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez gérer que votre propre compte.",
        )


@router.get("", response_model=list[UserProfile], dependencies=[Depends(require_admin)])
def list_users(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> list[UserProfile]:
    with engine.connect() as connection:
        rows = (
            connection.execute(
                text(
                    "SELECT id, `prénom` AS first_name, nom AS last_name, mail AS email, "
                    "anniversaire AS birthday, `téléphone` AS phone "
                    "FROM users ORDER BY id LIMIT :limit OFFSET :offset"
                ),
                {"limit": limit, "offset": offset},
            )
            .mappings()
            .all()
        )
    return [_profile(row) for row in rows]


@router.get("/{user_id}", response_model=UserProfile)
def get_user(user_id: int, user: CurrentUser) -> UserProfile:
    _ensure_owner_or_admin(user_id, user)
    with engine.connect() as connection:
        row = (
            connection.execute(
                text(
                    "SELECT id, `prénom` AS first_name, nom AS last_name, mail AS email, "
                    "anniversaire AS birthday, `téléphone` AS phone FROM users WHERE id = :id"
                ),
                {"id": user_id},
            )
            .mappings()
            .one_or_none()
        )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Compte introuvable.")
    return _profile(row)


@router.patch("/{user_id}", response_model=UserProfile)
def update_user(
    user_id: int,
    payload: UserProfileUpdate,
    user: CurrentUser,
) -> UserProfile:
    _ensure_owner_or_admin(user_id, user)
    column_names = {
        "first_name": "`prénom`",
        "last_name": "nom",
        "email": "mail",
        "birthday": "anniversaire",
        "phone": "`téléphone`",
    }
    changes = payload.model_dump(exclude_unset=True)
    assignments = ", ".join(f"{column_names[field]} = :{field}" for field in changes)
    parameters = {**changes, "id": user_id}

    try:
        with engine.begin() as connection:
            result = connection.execute(
                text(f"UPDATE users SET {assignments} WHERE id = :id"),
                parameters,
            )
            if result.rowcount == 0:
                exists = connection.execute(
                    text("SELECT 1 FROM users WHERE id = :id"), {"id": user_id}
                ).first()
                if exists is None:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail="Compte introuvable.",
                    )
            row = (
                connection.execute(
                    text(
                        "SELECT id, `prénom` AS first_name, nom AS last_name, mail AS email, "
                        "anniversaire AS birthday, `téléphone` AS phone "
                        "FROM users WHERE id = :id"
                    ),
                    {"id": user_id},
                )
                .mappings()
                .one()
            )
    except IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Un compte avec cette adresse e-mail existe déjà.",
        ) from None
    return _profile(row)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, user: CurrentUser) -> None:
    _ensure_owner_or_admin(user_id, user)
    with engine.begin() as connection:
        result = connection.execute(text("DELETE FROM users WHERE id = :id"), {"id": user_id})
    if result.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Compte introuvable.")
