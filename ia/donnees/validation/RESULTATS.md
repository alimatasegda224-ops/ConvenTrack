# Fiabilité de l'extraction : corpus de validation (15 conventions fictives)

Modèle : `qwen2.5-3b-instruct-q4_k_m.gguf` · durée moyenne par PDF : 80 s (min 68 s, max 109 s).

| Champ | Règles seules | Modèle + règles |
|---|---|---|
| reference | 12/15 | 15/15 |
| intitule | 0/15 | 14/15 |
| objet | 8/15 | 13/15 |
| type_convention | 0/15 | 10/15 |
| partenaire | 5/15 | 14/15 |
| date_signature | 13/15 | 15/15 |
| date_effet | 8/15 | 13/15 |
| duree_mois | 14/15 | 15/15 |
| date_fin | 7/15 | 13/15 |
| tacite_reconduction | 8/15 | 11/15 |
| responsable_suivi | 9/15 | 11/15 |
| **Total** | **84/165 (51%)** | **144/165 (87%)** |
| Champs faux non vides | 2 | 5 |

## Erreurs restantes (modèle + règles)

- val_02_stage_entreprise.pdf · partenaire : proposé 'société Kanazoé Ingénierie', attendu 'Kanazoé Ingénierie SARL'
- val_02_stage_entreprise.pdf · tacite_reconduction : proposé None, attendu False
- val_02_stage_entreprise.pdf · responsable_suivi : proposé None, attendu 'Fatou Zongo'
- val_03_protocole_accord.pdf · objet : proposé None, attendu "la conduite de recherches communes sur le stockage de l'énergie solaire par batteries de seconde vie"
- val_03_protocole_accord.pdf · tacite_reconduction : proposé None, attendu False
- val_04_contrat_recherche.pdf · intitule : proposé None, attendu 'Contrat de collaboration de recherche'
- val_05_formation_ministere.pdf · date_effet : proposé None, attendu '2026-05-05'
- val_05_formation_ministere.pdf · date_fin : proposé None, attendu '2027-05-05'
- val_05_formation_ministere.pdf · responsable_suivi : proposé None, attendu 'Issouf Sawadogo'
- val_06_mobilite.pdf · type_convention : proposé None, attendu 'Mobilité'
- val_07_lettre_accord.pdf · objet : proposé "lettre d'accord de partenariat pour soutenir les ateliers d'entrepreneuriat vert", attendu "soutenir les ateliers d'entrepreneuriat vert organisés par le 2iE au profit de ses étudiants"
- val_07_lettre_accord.pdf · responsable_suivi : proposé None, attendu 'Fatou Zongo'
- val_08_convention_longue.pdf · tacite_reconduction : proposé None, attendu True
- val_09_dates_en_lettres.pdf · type_convention : proposé None, attendu 'Recherche'
- val_11_lendemain_signature.pdf · type_convention : proposé 'Formation', attendu 'Mobilité'
- val_11_lendemain_signature.pdf · date_effet : proposé None, attendu '2026-10-01'
- val_11_lendemain_signature.pdf · date_fin : proposé None, attendu '2029-10-01'
- val_12_point_focal.pdf · type_convention : proposé 'Formation', attendu 'Recherche'
- val_12_point_focal.pdf · responsable_suivi : proposé None, attendu 'Issouf Sawadogo'
- val_14_mois_en_lettres.pdf · tacite_reconduction : proposé None, attendu False
- val_15_deux_signatures.pdf · type_convention : proposé 'Formation', attendu 'Académique'
