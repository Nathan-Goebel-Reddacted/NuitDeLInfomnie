import logging

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text

import auth
from auth import AuthenticatedUser, CurrentAdmin, RegisterRequest, Role

logger = logging.getLogger("api.admin")
router = APIRouter(prefix="/auth/admin", tags=["admin"])


class CreateUserRequest(RegisterRequest):
    role: Role = "user"


class RoleUpdate(BaseModel):
    role: Role


def _user_by_id(user_id: int) -> AuthenticatedUser:
    with auth.engine.connect() as connection:
        row = (
            connection.execute(
                text(
                    "SELECT id, prénom AS first_name, nom AS last_name, mail AS email, role "
                    "FROM users WHERE id = :id"
                ),
                {"id": user_id},
            )
            .mappings()
            .one_or_none()
        )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Compte introuvable.")
    return auth._public_user(row)


@router.get("/users", response_model=list[AuthenticatedUser])
def list_users(admin: CurrentAdmin) -> list[AuthenticatedUser]:
    with auth.engine.connect() as connection:
        rows = (
            connection.execute(
                text(
                    "SELECT id, prénom AS first_name, nom AS last_name, mail AS email, role "
                    "FROM users ORDER BY role = 'admin' DESC, nom, prénom"
                )
            )
            .mappings()
            .all()
        )
    return [auth._public_user(row) for row in rows]


@router.post("/users", response_model=AuthenticatedUser, status_code=status.HTTP_201_CREATED)
def create_user(payload: CreateUserRequest, admin: CurrentAdmin) -> AuthenticatedUser:
    user = auth.create_user(payload, payload.role)
    logger.info(
        "Compte %s créé par l'administrateur %s",
        user.id,
        admin.id,
        extra={"fields": {"target_user": user.id, "role": user.role, "admin": admin.id}},
    )
    return user


@router.patch("/users/{user_id}", response_model=AuthenticatedUser)
def update_role(user_id: int, payload: RoleUpdate, admin: CurrentAdmin) -> AuthenticatedUser:
    if user_id == admin.id and payload.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous ne pouvez pas retirer vos propres droits d'administrateur.",
        )
    _user_by_id(user_id)
    with auth.engine.begin() as connection:
        connection.execute(
            text("UPDATE users SET role = :role WHERE id = :id"),
            {"role": payload.role, "id": user_id},
        )
    logger.info(
        "Rôle du compte %s passé à %s par l'administrateur %s",
        user_id,
        payload.role,
        admin.id,
        extra={"fields": {"target_user": user_id, "role": payload.role, "admin": admin.id}},
    )
    return _user_by_id(user_id)
