import argparse
import sys

from sqlalchemy import text

from db import engine
from schema import ensure_user_roles


def main() -> int:
    parser = argparse.ArgumentParser(description="Donne ou retire les droits administrateur.")
    parser.add_argument("email", help="adresse e-mail du compte")
    parser.add_argument("--retirer", action="store_true", help="retire les droits")
    args = parser.parse_args()

    ensure_user_roles(engine)
    email = args.email.strip().lower()
    role = "user" if args.retirer else "admin"
    with engine.begin() as connection:
        result = connection.execute(
            text("UPDATE users SET role = :role WHERE mail = :email"),
            {"role": role, "email": email},
        )
        found = connection.execute(
            text("SELECT COUNT(*) FROM users WHERE mail = :email"), {"email": email}
        ).scalar_one()

    if not found:
        print(f"Aucun compte pour {email}. Créez-le d'abord sur /inscription.", file=sys.stderr)
        return 1
    state = "n'est plus administrateur" if args.retirer else "est maintenant administrateur"
    print(f"{email} {state}." if result.rowcount else f"{email} {state} (inchangé).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
