# Tests transverses

- `integration/` : API + vraie base de données, droits par profil, contraintes SQL.
- `bout_en_bout/` : parcours des stories Must avec Playwright (Chrome, Firefox, Edge ; ENF-09).
- `performance/` : 1 000 conventions, liste < 2 s et recherche < 3 s (ENF-03).

Les tests unitaires sont dans chaque module (`backend/<module>/tests/`, `ia/tests/`, `frontend/src/tests/`).
