import json

from app.strand.tools.incident import list_incidents, report_incident, update_incident


def test_report_update_list_cycle(db_conn):
    with db_conn.cursor() as cur:
        cur.execute("DELETE FROM incident")

    report_incident("blessure", "chute en montagne", zone="france")
    incident_id = json.loads(list_incidents())[0]["id"]

    assert "mis à jour" in update_incident(incident_id, status="en_cours").lower()

    rows = json.loads(list_incidents(status="en_cours"))
    assert any(r["id"] == incident_id and r["status"] == "en_cours" for r in rows)


def test_update_invalid_status(db_conn):
    report_incident("autre")
    incident_id = json.loads(list_incidents())[0]["id"]
    assert "statut invalide" in update_incident(incident_id, status="n_importe_quoi").lower()


def test_update_unknown_incident(db_conn):
    assert "aucun incident" in update_incident(999999, status="clos").lower()
