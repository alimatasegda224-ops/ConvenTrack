"""ExtracteurRegex : version 1 du composant, par expressions régulières (ADR-02).

Étapes 2 à 6 de la partie 7 du L2 : dates rattachées à leur champ par les mots voisins,
durée convertie en mois, objet, partenaire, puis contrôle de cohérence (RG-02).
Principe : un champ vide vaut mieux qu'un champ faux ; chaque valeur garde son extrait source.
"""

import re
from datetime import date, timedelta

from ia.metadonnees_proposees import ChampPropose, MetadonneesProposees
from ia.normalisation import MOIS, NOMBRES, ajouter_mois, en_ligne, normaliser

LONGUEUR_EXTRAIT = 120
ECART_MAX = 60  # caractères au plus entre le mot indicateur et la date

_MOIS = "|".join(MOIS)
RE_DATE = re.compile(
    rf"\b(?:(?P<j>\d{{1,2}})[/.\-](?P<m>\d{{1,2}})[/.\-](?P<a>\d{{4}})"
    rf"|(?P<jl>1er|\d{{1,2}})\s+(?P<ml>{_MOIS})\s+(?P<al>\d{{4}}))\b",
    re.IGNORECASE,
)

# Mots qui rattachent une date à son champ (étape 2) ; le plus proche de la date l'emporte.
INDICES = {
    "date_signature": [
        r"\bfait\b",
        r"\bsign[ée]e?s?\b",
        r"date de signature",
        # « Ouagadougou, le » ; (?-i:…) : la ville commence par une majuscule, pas « effet le »
        r"(?:^|\n)(?-i:[A-ZÀ-Ý])[\w'\-]+(?: [\w'\-]+)?,?\s+le\s*$",
    ],
    "date_effet": [
        r"prend(?:ra)? effet",
        r"entre(?:ra)? en vigueur",
        r"[àa] compter du",
        r"[àa] partir du",
        r"valable du",
        r"date d'effet",
    ],
    "date_fin": [
        r"expire(?:ra)?",
        r"prend(?:ra)? fin",
        r"jusqu'(?:au|à)",
        r"date de fin",
        r"se termine(?:ra)?",
    ],
}
RE_EFFET_SIGNATURE = re.compile(
    r"(?:entre|entrera|prend|prendra)\s+(?:en vigueur|effet)\s+[àa]\s+(?:la\s+)?date\s+de\s+"
    r"(?:sa|la)\s+signature",
    re.IGNORECASE,
)
RE_FIN_PHRASE = re.compile(r"[.;](?=\s)|\n\n")

# Durée (étape 3) : « trois (3) ans », « 24 mois », « cinq ans », « d'un (1) an ».
_NOMBRES = "|".join(sorted(NOMBRES, key=len, reverse=True))
RE_DUREE = re.compile(
    rf"(?:\b(?P<lettres>[a-zéè\-]+)\s*\(\s*(?P<chiffres>\d+)\s*\)|\b(?P<nombre>\d+)"
    rf"|\b(?P<mot>{_NOMBRES}))\s+(?P<unite>ans?|ann[ée]es?|mois)\b",
    re.IGNORECASE,
)
RE_PHRASE_DUREE = re.compile(r"dur[ée]e|conclue?s?\s+pour|valable|p[ée]riode", re.IGNORECASE)
RE_PHRASE_PIEGE = re.compile(r"pr[ée]avis|mise en demeure|d[ée]lai", re.IGNORECASE)

# Objet (étape 4) : rubrique « Objet », « Article 1 - Objet », « TITRE I - OBJET »…
RE_RUBRIQUE_OBJET = re.compile(
    r"^[ \t]*(?:[-•][ \t]*)?"
    r"(?:(?:article|titre)[ \t]+(?:\d+(?:er)?|premier|[ivx]+)[ \t]*[-:.]?[ \t]*)?"
    r"objet(?:[ \t]+de[ \t]+(?:la[ \t]+convention|l'accord|la[ \t]+pr[ée]sente[ \t]+convention))?"
    r"(?:[ \t]*[:.\-][ \t]*|[ \t]*(?=\n))",
    re.IGNORECASE | re.MULTILINE,
)
RE_FIN_OBJET = re.compile(r"\.(?=\s|$)")

# Partenaire (étape 5) : bloc « Entre … d'une part, et … d'autre part ».
RE_DEBUT_PARTIES = re.compile(r"\bentre\b|les soussign[ée]s", re.IGNORECASE)
# \s+ : un retour à la ligne du PDF peut tomber entre deux mots (« d'une », puis « part »).
RE_UNE_PART = re.compile(r"d'une\s+part", re.IGNORECASE)
RE_AUTRE_PART = re.compile(r"d'autre\s+part", re.IGNORECASE)
RE_AVANT_NOM = re.compile(r"^[\s,;:\-•]*(?:et\b)?[\s,;:\-•]*", re.IGNORECASE)
RE_APRES_NOM = re.compile(
    r",|;| ci-apr[eè]s| repr[ée]sent| dont | sise? | d'une part| d'autre part", re.IGNORECASE
)
RE_ARTICLE = re.compile(r"^(?:l'|la |le |les )", re.IGNORECASE)
RE_GENRE = re.compile(r"^(?:association|ONG)\s+", re.IGNORECASE)
RE_SIGLE_FINAL = re.compile(r"\s*\([A-Z0-9]{2,}\)$")
RE_2IE = re.compile(r"2iE|institut international d'ing", re.IGNORECASE)

RE_REFERENCE = re.compile(r"\b[A-Z]{2,}-\d{4}-\d{2,4}\b")


def _extrait(texte: str) -> str:
    return en_ligne(texte)[:LONGUEUR_EXTRAIT]


def _date(m: re.Match[str]) -> date | None:
    try:
        if m["a"]:
            return date(int(m["a"]), int(m["m"]), int(m["j"]))
        jour = 1 if m["jl"].lower() == "1er" else int(m["jl"])
        return date(int(m["al"]), MOIS[m["ml"].lower()], jour)
    except ValueError:  # 31/02/2026 : pas une date
        return None


def _contexte(texte: str, position: int) -> str:
    """Le début de la phrase qui précède la date (150 caractères au plus)."""
    contexte = texte[max(0, position - 150) : position]
    fins = list(RE_FIN_PHRASE.finditer(contexte))
    return contexte[fins[-1].end() :] if fins else contexte


def _champ_de_date(contexte: str) -> tuple[str, int] | None:
    """Champ indiqué par le mot le plus proche de la date, et début de ce mot."""
    meilleur: tuple[int, str, int] | None = None
    for champ, motifs in INDICES.items():
        for motif in motifs:
            # une espace du motif accepte aussi un retour à la ligne entre « prend » et « effet »
            souple = motif.replace(" ", r"\s+")
            for m in re.finditer(souple, contexte, re.IGNORECASE | re.MULTILINE):
                if len(contexte) - m.end() <= ECART_MAX and (
                    meilleur is None or m.end() > meilleur[0]
                ):
                    meilleur = (m.end(), champ, m.start())
    return (meilleur[1], meilleur[2]) if meilleur else None


def _phrases(texte: str) -> list[str]:
    bornes = [0, *(m.end() for m in RE_FIN_PHRASE.finditer(texte)), len(texte)]
    return [texte[a:b] for a, b in zip(bornes, bornes[1:], strict=False)]


def _nom_partie(segment: str) -> str:
    nom = RE_AVANT_NOM.sub("", en_ligne(segment), count=1)
    fin = RE_APRES_NOM.search(nom)
    nom = nom[: fin.start()] if fin else nom
    nom = RE_GENRE.sub("", RE_ARTICLE.sub("", nom.strip()))
    return RE_SIGLE_FINAL.sub("", nom).strip()


class ExtracteurRegex:
    def extraire_metadonnees(self, texte: str) -> MetadonneesProposees:
        """Dates, durée, objet et partenaire repérés par les mots voisins (L2 7, étapes 2 à 6)."""
        t = normaliser(texte)
        resultat = MetadonneesProposees()
        self._dates(t, resultat)
        resultat.duree_mois = self._duree(t)
        resultat.objet = self._objet(t)
        resultat.partenaire = self._partenaire(t)
        reference = RE_REFERENCE.search(t)
        if reference:
            resultat.reference = ChampPropose(reference.group(), _extrait(reference.group()))
        self._coherence(resultat)
        return resultat

    # Étape 2 : chaque date est rattachée au champ du mot indicateur le plus proche.
    def _dates(self, t: str, r: MetadonneesProposees) -> None:
        for m in RE_DATE.finditer(t):
            valeur = _date(m)
            contexte = _contexte(t, m.start())
            trouve = _champ_de_date(contexte)
            if valeur is None or trouve is None:
                continue
            champ, debut = trouve
            if getattr(r, champ).valeur is None:
                setattr(r, champ, ChampPropose(valeur, _extrait(contexte[debut:] + m.group())))
        # « Il entre en vigueur à la date de sa signature »
        if r.date_effet.valeur is None and r.date_signature.valeur is not None:
            m = RE_EFFET_SIGNATURE.search(t)
            if m:
                r.date_effet = ChampPropose(r.date_signature.valeur, _extrait(m.group()))

    # Étape 3 : la durée est cherchée dans les phrases qui parlent de durée, hors préavis.
    def _duree(self, t: str) -> ChampPropose[int]:
        for phrase in _phrases(t):
            if not RE_PHRASE_DUREE.search(phrase) or RE_PHRASE_PIEGE.search(phrase):
                continue
            m = RE_DUREE.search(phrase)
            if not m:
                continue
            n = int(m["chiffres"] or m["nombre"] or NOMBRES[m["mot"].lower()])
            mois = n * 12 if m["unite"].lower().startswith("an") else n
            return ChampPropose(mois, _extrait(m.group()))
        return ChampPropose()

    # Étape 4 : première phrase qui suit la rubrique « Objet ».
    def _objet(self, t: str) -> ChampPropose[str]:
        m = RE_RUBRIQUE_OBJET.search(t)
        if not m:
            return ChampPropose()
        suite = t[m.end() :].lstrip()
        fin = RE_FIN_OBJET.search(suite)
        objet = en_ligne(suite[: fin.end()] if fin else suite.split("\n\n")[0])
        return ChampPropose(objet, _extrait(objet)) if objet else ChampPropose()

    # Étape 5 : bloc des parties ; la partie retenue est celle qui n'est pas 2iE.
    def _partenaire(self, t: str) -> ChampPropose[str]:
        une = RE_UNE_PART.search(t)
        autre = RE_AUTRE_PART.search(t, une.end()) if une else None
        debuts = list(RE_DEBUT_PARTIES.finditer(t, 0, une.start())) if une else []
        if not (une and autre and debuts):
            return ChampPropose()
        segments = [t[debuts[-1].end() : une.start()], t[une.end() : autre.start()]]
        candidats = [(s, _nom_partie(s)) for s in segments]
        autres = [(s, nom) for s, nom in candidats if nom and not RE_2IE.search(nom)]
        if len(autres) != 1:  # deux partenaires ou aucun : on ne devine pas
            return ChampPropose()
        segment, nom = autres[0]
        return ChampPropose(nom, _extrait(RE_AVANT_NOM.sub("", en_ligne(segment), count=1)))

    # Étape 6 : cohérence des dates et de la durée (RG-02).
    def _coherence(self, r: MetadonneesProposees) -> None:
        effet, fin, duree = r.date_effet.valeur, r.date_fin.valeur, r.duree_mois.valeur
        if effet and duree and not fin:
            r.date_fin = ChampPropose(
                ajouter_mois(effet, duree), "calculée : date d'effet + durée (RG-02)"
            )
        elif effet and fin and not duree:
            mois = (fin.year - effet.year) * 12 + fin.month - effet.month
            for m in (mois, mois + 1):
                if m > 0 and fin in (ajouter_mois(effet, m), ajouter_mois(effet, m) - timedelta(1)):
                    r.duree_mois = ChampPropose(m, "déduite des dates d'effet et de fin")
                    break
        elif effet and fin and duree:
            calculee = ajouter_mois(effet, duree)
            # Une fin la veille de la date calculée est la rédaction usuelle (« au 31 mars »).
            if fin not in (calculee, calculee - timedelta(days=1)):
                r.avertissements.append(
                    f"La date de fin ({fin:%d/%m/%Y}) ne correspond pas à la date d'effet plus "
                    f"la durée ({duree} mois) : à vérifier (RG-02)."
                )
