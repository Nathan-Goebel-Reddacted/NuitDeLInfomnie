import getpass
import os

from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from auth import RegisterRequest, hash_password, is_admin_email
from db import engine


def create_admin_account(email: str, first_name: str, last_name: str, password: str) -> int:
    try:
        user = RegisterRequest(
            email=email,
            first_name=first_name,
            last_name=last_name,
            password=password,
        )
    except ValidationError as exc:
        raise ValueError("Données de compte administrateur invalides.") from exc

    if not is_admin_email(user.email):
        raise ValueError("L'adresse doit être déclarée dans ADMIN_EMAILS.")

    try:
        with engine.begin() as connection:
            result = connection.execute(
                text(
                    "INSERT INTO users (nom, `prénom`, mail, password_hash) "
                    "VALUES (:last_name, :first_name, :email, :password_hash)"
                ),
                {
                    "last_name": user.last_name,
                    "first_name": user.first_name,
                    "email": user.email,
                    "password_hash": hash_password(user.password),
                },
            )
            user_id = result.lastrowid
    except IntegrityError as exc:
        raise ValueError("Un compte existe déjà pour cette adresse.") from exc

    if user_id is None:
        raise RuntimeError("MySQL n'a pas renvoyé l'identifiant du compte créé.")
    return user_id


def main() -> None:
    if not os.environ.get("ADMIN_EMAILS", "").strip():
        raise SystemExit("Définir ADMIN_EMAILS avant de créer un administrateur.")
    email = input("E-mail administrateur: ")
    first_name = input("Prénom: ")
    last_name = input("Nom: ")
    password = getpass.getpass("Mot de passe (8 caractères minimum): ")
    confirmation = getpass.getpass("Confirmer le mot de passe: ")
    if password != confirmation:
        raise SystemExit("Les mots de passe ne correspondent pas.")
    try:
        user_id = create_admin_account(email, first_name, last_name, password)
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    print(f"Administrateur créé (id={user_id}).")


if __name__ == "__main__":
    main()
