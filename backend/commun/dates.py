"""Calculs de dates partagés par les échéances et le suivi."""

import calendar
from datetime import date, timedelta


def ajouter_mois(jour: date, nombre: int) -> date:
    mois_total = jour.month - 1 + nombre
    annee = jour.year + mois_total // 12
    mois = mois_total % 12 + 1
    return date(annee, mois, min(jour.day, calendar.monthrange(annee, mois)[1]))


def mois_entre(debut: date, fin: date) -> int:
    lendemain = fin + timedelta(days=1)
    mois = (lendemain.year - debut.year) * 12 + lendemain.month - debut.month
    if lendemain.day < debut.day:
        mois -= 1
    return max(1, mois)
