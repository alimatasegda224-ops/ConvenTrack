"""Point d'entrée quotidien pour le cron/cPanel (US-08 et US-17)."""

from datetime import date

from backend.commun import charger_modeles as _charger_modeles  # noqa: F401
from backend.commun.base_de_donnees import SessionLocal
from backend.echeances.services.notificateurs.notificateur_courriel import NotificateurCourriel
from backend.echeances.services.service_echeances import mettre_a_jour_statuts
from backend.echeances.services.service_notifications import notifier_echeances


def executer_tache_quotidienne(aujourd_hui: date | None = None) -> dict[str, object]:
    with SessionLocal() as session:
        derniere_maj = mettre_a_jour_statuts(session, aujourd_hui)
        notificateur = NotificateurCourriel()
        if not notificateur.est_configure:
            return {
                "derniereMiseAJour": derniere_maj,
                "courriels": {"envoyees": 0, "deja_envoyees": 0, "echecs": 0},
                "smtpConfigure": False,
            }
        resultat = notifier_echeances(session, notificateur, aujourd_hui)
        return {
            "derniereMiseAJour": derniere_maj,
            "courriels": resultat,
            "smtpConfigure": True,
        }


def main() -> None:
    resultat = executer_tache_quotidienne()
    print(resultat)
    if resultat["courriels"]["echecs"]:  # type: ignore[index]
        raise SystemExit(1)


if __name__ == "__main__":
    main()
