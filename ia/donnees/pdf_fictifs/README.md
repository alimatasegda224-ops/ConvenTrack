# PDF fictifs

10 conventions fictives (`pdf_01.pdf` à `pdf_10.pdf`) rédigées par l'équipe, sans aucune donnée réelle.
Les PDF 1 à 6 servent à mettre au point les règles ; les PDF 7 à 10 restent de côté pour l'évaluation finale.
`scan_fictif.pdf` n'a pas de couche texte : il simule un PDF scanné (erreur TEXTE_NON_LISIBLE).

Le texte de chaque convention est dans `../conventions_fictives.py` et les 60 valeurs attendues dans
`../verite_terrain.json`. Pour régénérer les PDF : `pip install fpdf2`, puis, depuis la racine du dépôt,
`python -m ia.donnees.generer_pdf_fictifs`.

Mesure de l'objectif O4 : `python -m ia.evaluation` (nécessite pdfplumber).
