"""Format de sortie du composant IA (L2 partie 7)."""

from dataclasses import dataclass, field, fields
from datetime import date


@dataclass
class ChampPropose[T]:
    """Une valeur proposée et l'extrait du texte d'où elle vient (au plus 120 caractères).

    Un champ vide (valeur None) vaut mieux qu'un champ faux : il se voit à la relecture.
    """

    valeur: T | None = None
    extrait: str | None = None


@dataclass
class MetadonneesProposees:
    """Les 6 champs clés de l'objectif O4, la référence, et les champs du formulaire que seul
    le modèle local sait proposer (intitulé, type, tacite reconduction, responsable de suivi)."""

    date_signature: ChampPropose[date] = field(default_factory=ChampPropose)
    date_effet: ChampPropose[date] = field(default_factory=ChampPropose)
    date_fin: ChampPropose[date] = field(default_factory=ChampPropose)
    duree_mois: ChampPropose[int] = field(default_factory=ChampPropose)
    objet: ChampPropose[str] = field(default_factory=ChampPropose)
    partenaire: ChampPropose[str] = field(default_factory=ChampPropose)
    reference: ChampPropose[str] = field(default_factory=ChampPropose)
    # Proposés par le modèle local seulement (ExtracteurLlm) ; les règles les laissent vides.
    intitule: ChampPropose[str] = field(default_factory=ChampPropose)
    type_convention: ChampPropose[str] = field(default_factory=ChampPropose)
    tacite_reconduction: ChampPropose[bool] = field(default_factory=ChampPropose)
    responsable_suivi: ChampPropose[str] = field(default_factory=ChampPropose)
    avertissements: list[str] = field(default_factory=list)

    def en_json(self) -> dict:
        """Réponse de POST /api/conventions/extraction, clés en camelCase comme le frontend
        (type MetadonneesProposees de frontend/src/api/types.ts) ; dates au format AAAA-MM-JJ."""

        def camel(nom: str) -> str:
            tete, *reste = nom.split("_")
            return tete + "".join(m.capitalize() for m in reste)

        def valeur(v: object) -> object:
            return v.isoformat() if isinstance(v, date) else v

        corps: dict = {
            camel(f.name): {
                "valeur": valeur(getattr(self, f.name).valeur),
                "extrait": getattr(self, f.name).extrait,
            }
            for f in fields(self)
            if f.name != "avertissements"
        }
        corps["avertissements"] = list(self.avertissements)
        return corps
