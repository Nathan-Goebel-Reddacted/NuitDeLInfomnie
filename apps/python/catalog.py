from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field, field_validator, model_validator
from sqlalchemy import text
from sqlalchemy.engine import Connection
from sqlalchemy.exc import IntegrityError

from auth import require_admin
from db import engine

router = APIRouter(tags=["catalogue"])


class TagCreate(BaseModel):
    label: str = Field(min_length=1, max_length=100)

    @field_validator("label", mode="before")
    @classmethod
    def strip_label(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class TagUpdate(TagCreate):
    pass


class TagResponse(BaseModel):
    id: int
    label: str


class LibraryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=20_000)
    tag_id: int | None = None

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class LibraryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=20_000)
    tag_id: int | None = None

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def validate_patch(self) -> "LibraryUpdate":
        if not self.model_fields_set:
            raise ValueError("Au moins un champ doit être renseigné.")
        if "name" in self.model_fields_set and self.name is None:
            raise ValueError("Le nom ne peut pas être vide.")
        return self


class LibraryResponse(BaseModel):
    id: int
    name: str
    description: str | None
    tag_id: int | None
    tag: str | None


def _library_select() -> str:
    return (
        "SELECT b.id, b.nom AS name, b.description, b.`idTag` AS tag_id, "
        "t.`Tag` AS tag FROM `Bibliothèque` b "
        "LEFT JOIN tag t ON t.`Id` = b.`idTag`"
    )


def _ensure_tag_exists(connection: Connection, tag_id: int | None) -> None:
    if tag_id is None:
        return
    exists = connection.execute(text("SELECT 1 FROM tag WHERE `Id` = :id"), {"id": tag_id}).first()
    if exists is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Le tag indiqué n'existe pas.",
        )


@router.get("/tags", response_model=list[TagResponse])
def list_tags() -> list[TagResponse]:
    with engine.connect() as connection:
        rows = (
            connection.execute(text("SELECT `Id` AS id, `Tag` AS label FROM tag ORDER BY `Tag`"))
            .mappings()
            .all()
        )
    return [TagResponse(**row) for row in rows]


@router.get("/tags/{tag_id}", response_model=TagResponse)
def get_tag(tag_id: int) -> TagResponse:
    with engine.connect() as connection:
        row = (
            connection.execute(
                text("SELECT `Id` AS id, `Tag` AS label FROM tag WHERE `Id` = :id"),
                {"id": tag_id},
            )
            .mappings()
            .one_or_none()
        )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tag introuvable.")
    return TagResponse(**row)


@router.post(
    "/tags",
    response_model=TagResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_tag(payload: TagCreate) -> TagResponse:
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("INSERT INTO tag (`Tag`) VALUES (:label)"),
                {"label": payload.label},
            )
            tag_id = result.lastrowid
    except IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce tag existe déjà.",
        ) from None
    if tag_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Impossible de créer le tag.",
        )
    return TagResponse(id=tag_id, label=payload.label)


@router.patch(
    "/tags/{tag_id}",
    response_model=TagResponse,
    dependencies=[Depends(require_admin)],
)
def update_tag(tag_id: int, payload: TagUpdate) -> TagResponse:
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("UPDATE tag SET `Tag` = :label WHERE `Id` = :id"),
                {"label": payload.label, "id": tag_id},
            )
            if result.rowcount == 0:
                exists = connection.execute(
                    text("SELECT 1 FROM tag WHERE `Id` = :id"), {"id": tag_id}
                ).first()
                if exists is None:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND, detail="Tag introuvable."
                    )
            row = (
                connection.execute(
                    text("SELECT `Id` AS id, `Tag` AS label FROM tag WHERE `Id` = :id"),
                    {"id": tag_id},
                )
                .mappings()
                .one()
            )
    except IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce tag existe déjà.",
        ) from None
    return TagResponse(**row)


@router.delete(
    "/tags/{tag_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_tag(tag_id: int) -> Response:
    with engine.begin() as connection:
        result = connection.execute(text("DELETE FROM tag WHERE `Id` = :id"), {"id": tag_id})
    if result.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tag introuvable.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/library", response_model=list[LibraryResponse])
def list_library(
    q: str | None = Query(default=None, max_length=150),
    tag_id: int | None = Query(default=None, ge=1),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> list[LibraryResponse]:
    sql = _library_select()
    clauses: list[str] = []
    parameters: dict[str, object] = {"limit": limit, "offset": offset}
    if q and q.strip():
        clauses.append("(b.nom LIKE :query OR b.description LIKE :query)")
        parameters["query"] = f"%{q.strip()}%"
    if tag_id is not None:
        clauses.append("b.`idTag` = :tag_id")
        parameters["tag_id"] = tag_id
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY b.id LIMIT :limit OFFSET :offset"
    with engine.connect() as connection:
        rows = connection.execute(text(sql), parameters).mappings().all()
    return [LibraryResponse(**row) for row in rows]


@router.get("/library/{entry_id}", response_model=LibraryResponse)
def get_library_entry(entry_id: int) -> LibraryResponse:
    with engine.connect() as connection:
        row = (
            connection.execute(
                text(_library_select() + " WHERE b.id = :id"),
                {"id": entry_id},
            )
            .mappings()
            .one_or_none()
        )
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entrée de bibliothèque introuvable.",
        )
    return LibraryResponse(**row)


@router.post(
    "/library",
    response_model=LibraryResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_library_entry(payload: LibraryCreate) -> LibraryResponse:
    with engine.begin() as connection:
        _ensure_tag_exists(connection, payload.tag_id)
        result = connection.execute(
            text(
                "INSERT INTO `Bibliothèque` (`idTag`, nom, description) "
                "VALUES (:tag_id, :name, :description)"
            ),
            payload.model_dump(),
        )
        entry_id = result.lastrowid
        if entry_id is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Impossible de créer l'entrée de bibliothèque.",
            )
        row = (
            connection.execute(
                text(_library_select() + " WHERE b.id = :id"),
                {"id": entry_id},
            )
            .mappings()
            .one()
        )
    return LibraryResponse(**row)


@router.patch(
    "/library/{entry_id}",
    response_model=LibraryResponse,
    dependencies=[Depends(require_admin)],
)
def update_library_entry(
    entry_id: int,
    payload: LibraryUpdate,
) -> LibraryResponse:
    changes = payload.model_dump(exclude_unset=True)
    column_names = {"name": "nom", "description": "description", "tag_id": "`idTag`"}
    assignments = ", ".join(f"{column_names[field]} = :{field}" for field in changes)
    parameters = {**changes, "id": entry_id}
    with engine.begin() as connection:
        exists = connection.execute(
            text("SELECT 1 FROM `Bibliothèque` WHERE id = :id"), {"id": entry_id}
        ).first()
        if exists is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Entrée de bibliothèque introuvable.",
            )
        if "tag_id" in changes:
            _ensure_tag_exists(connection, changes["tag_id"])
        connection.execute(
            text(f"UPDATE `Bibliothèque` SET {assignments} WHERE id = :id"),
            parameters,
        )
        row = (
            connection.execute(
                text(_library_select() + " WHERE b.id = :id"),
                {"id": entry_id},
            )
            .mappings()
            .one()
        )
    return LibraryResponse(**row)


@router.delete(
    "/library/{entry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_library_entry(entry_id: int) -> Response:
    with engine.begin() as connection:
        result = connection.execute(
            text("DELETE FROM `Bibliothèque` WHERE id = :id"), {"id": entry_id}
        )
    if result.rowcount == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entrée de bibliothèque introuvable.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
