import pymysql
from strands import tool

from app.strand.tools.db import _connect, _json


@tool
def list_users(limit: int = 50) -> str:
    """Liste les utilisateurs (id, nom, prénom, mail, téléphone). limit borne le nombre."""
    limit = max(1, min(limit, 200))
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(
                "SELECT id, nom, `prénom`, mail, `téléphone` FROM users ORDER BY id LIMIT %s",
                (limit,),
            )
            return _json(cur.fetchall())
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def search_users(terme: str) -> str:
    """Cherche des utilisateurs par nom, prénom ou mail (correspondance partielle)."""
    like = f"%{terme}%"
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(
                "SELECT id, nom, `prénom`, mail, `téléphone` FROM users "
                "WHERE nom LIKE %s OR `prénom` LIKE %s OR mail LIKE %s ORDER BY id LIMIT 50",
                (like, like, like),
            )
            return _json(cur.fetchall())
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def add_user(
    nom: str,
    prenom: str,
    mail: str,
    anniversaire: str | None = None,
    telephone: str | None = None,
) -> str:
    """Enregistre un utilisateur. anniversaire au format AAAA-MM-JJ. mail doit être unique."""
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(
                "INSERT INTO users (nom, `prénom`, anniversaire, mail, `téléphone`) "
                "VALUES (%s, %s, %s, %s, %s)",
                (nom, prenom, anniversaire, mail, telephone),
            )
            return f"Utilisateur créé (id={cur.lastrowid})."
    except pymysql.IntegrityError:
        return f"Un utilisateur avec le mail {mail} existe déjà."
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def list_tags() -> str:
    """Liste tous les tags (Id, Tag)."""
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT `Id`, `Tag` FROM tag ORDER BY `Tag`")
            return _json(cur.fetchall())
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def add_tag(tag: str) -> str:
    """Crée un tag. Le libellé doit être unique."""
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("INSERT INTO tag (`Tag`) VALUES (%s)", (tag,))
            return f"Tag créé (Id={cur.lastrowid})."
    except pymysql.IntegrityError:
        return f"Le tag « {tag} » existe déjà."
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def search_bibliotheque(terme: str) -> str:
    """Cherche des entrées de la bibliothèque par nom ou description, avec leur tag."""
    like = f"%{terme}%"
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(
                "SELECT b.id, b.nom, b.description, t.`Tag` AS tag "
                "FROM `Bibliothèque` b LEFT JOIN tag t ON b.`idTag` = t.`Id` "
                "WHERE b.nom LIKE %s OR b.description LIKE %s ORDER BY b.id LIMIT 50",
                (like, like),
            )
            return _json(cur.fetchall())
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def add_bibliotheque(nom: str, description: str, tag: str | None = None) -> str:
    """Ajoute une entrée à la bibliothèque. Le tag est créé s'il n'existe pas encore."""
    try:
        with _connect() as conn, conn.cursor() as cur:
            id_tag = None
            if tag:
                cur.execute("SELECT `Id` FROM tag WHERE `Tag` = %s", (tag,))
                row = cur.fetchone()
                if row is None:
                    cur.execute("INSERT INTO tag (`Tag`) VALUES (%s)", (tag,))
                    id_tag = cur.lastrowid
                else:
                    id_tag = row["Id"]
            cur.execute(
                "INSERT INTO `Bibliothèque` (`idTag`, nom, description) VALUES (%s, %s, %s)",
                (id_tag, nom, description),
            )
            return f"Entrée ajoutée à la bibliothèque (id={cur.lastrowid})."
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"
