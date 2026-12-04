-- ConvenTrack : schéma relationnel de référence 

CREATE TABLE profil (
    id INTEGER NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE CHECK (code IN ('ADMIN', 'GESTIONNAIRE', 'RESPONSABLE_SUIVI', 'JURISTE', 'DIRECTION')),
    libelle VARCHAR(60) NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE utilisateur (
    id INTEGER NOT NULL,
    identifiant VARCHAR(50) NOT NULL UNIQUE,
    nom VARCHAR(80) NOT NULL,
    prenom VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    mot_de_passe_hache VARCHAR(255) NOT NULL,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    profil_id INTEGER NOT NULL,
    date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cree_par_id INTEGER,
    date_modification TIMESTAMP,
    modifie_par_id INTEGER,
    PRIMARY KEY (id),
    CONSTRAINT fk_utilisateur_profil_id FOREIGN KEY (profil_id) REFERENCES profil (id) ON DELETE RESTRICT,
    CONSTRAINT fk_utilisateur_cree_par_id FOREIGN KEY (cree_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT,
    CONSTRAINT fk_utilisateur_modifie_par_id FOREIGN KEY (modifie_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE type_convention (
    id INTEGER NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    libelle VARCHAR(80) NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE partenaire (
    id INTEGER NOT NULL,
    nom VARCHAR(150) NOT NULL,
    sigle VARCHAR(30),
    type_organisation VARCHAR(50) NOT NULL,
    pays VARCHAR(60) NOT NULL,
    ville VARCHAR(80),
    site_web VARCHAR(200),
    contacts VARCHAR(500),
    date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cree_par_id INTEGER,
    date_modification TIMESTAMP,
    modifie_par_id INTEGER,
    PRIMARY KEY (id),
    CONSTRAINT fk_partenaire_cree_par_id FOREIGN KEY (cree_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT,
    CONSTRAINT fk_partenaire_modifie_par_id FOREIGN KEY (modifie_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE convention (
    id INTEGER NOT NULL,
    reference VARCHAR(40) NOT NULL UNIQUE,
    intitule VARCHAR(200) NOT NULL,
    objet TEXT,
    date_signature DATE,
    date_effet DATE NOT NULL,
    date_fin DATE NOT NULL CHECK (date_fin > date_effet),
    duree_mois INTEGER CHECK (duree_mois > 0),
    tacite_reconduction BOOLEAN NOT NULL DEFAULT FALSE,
    statut VARCHAR(20) NOT NULL DEFAULT 'BROUILLON' CHECK (statut IN ('BROUILLON', 'EN_VALIDATION', 'ACTIVE', 'A_RENOUVELER', 'EXPIREE', 'RESILIEE')),
    confidentielle BOOLEAN NOT NULL DEFAULT FALSE,
    type_convention_id INTEGER NOT NULL,
    responsable_suivi_id INTEGER NOT NULL,
    convention_origine_id INTEGER,
    date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cree_par_id INTEGER,
    date_modification TIMESTAMP,
    modifie_par_id INTEGER,
    PRIMARY KEY (id),
    CONSTRAINT fk_convention_type_convention_id FOREIGN KEY (type_convention_id) REFERENCES type_convention (id) ON DELETE RESTRICT,
    CONSTRAINT fk_convention_responsable_suivi_id FOREIGN KEY (responsable_suivi_id) REFERENCES utilisateur (id) ON DELETE RESTRICT,
    CONSTRAINT fk_convention_convention_origine_id FOREIGN KEY (convention_origine_id) REFERENCES convention (id) ON DELETE RESTRICT,
    CONSTRAINT fk_convention_cree_par_id FOREIGN KEY (cree_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT,
    CONSTRAINT fk_convention_modifie_par_id FOREIGN KEY (modifie_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE convention_partenaire (
    convention_id INTEGER NOT NULL,
    partenaire_id INTEGER NOT NULL,
    date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cree_par_id INTEGER,
    PRIMARY KEY (convention_id, partenaire_id),
    CONSTRAINT fk_convention_partenaire_convention_id FOREIGN KEY (convention_id) REFERENCES convention (id) ON DELETE RESTRICT,
    CONSTRAINT fk_convention_partenaire_partenaire_id FOREIGN KEY (partenaire_id) REFERENCES partenaire (id) ON DELETE RESTRICT,
    CONSTRAINT fk_convention_partenaire_cree_par_id FOREIGN KEY (cree_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE version_document (
    id INTEGER NOT NULL,
    convention_id INTEGER NOT NULL,
    numero INTEGER NOT NULL CHECK (numero > 0),
    fichier_pdf VARCHAR(255) NOT NULL,
    date_depot TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    est_reference BOOLEAN NOT NULL DEFAULT FALSE,
    deposant_id INTEGER NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_version_document_convention_id_numero UNIQUE (convention_id, numero),
    CONSTRAINT fk_version_document_convention_id FOREIGN KEY (convention_id) REFERENCES convention (id) ON DELETE RESTRICT,
    CONSTRAINT fk_version_document_deposant_id FOREIGN KEY (deposant_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE engagement (
    id INTEGER NOT NULL,
    convention_id INTEGER NOT NULL,
    partie_concernee VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    echeance DATE NOT NULL,
    statut VARCHAR(20) NOT NULL DEFAULT 'A_REALISER' CHECK (statut IN ('A_REALISER', 'REALISE', 'EN_RETARD')),
    date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cree_par_id INTEGER,
    date_modification TIMESTAMP,
    modifie_par_id INTEGER,
    PRIMARY KEY (id),
    CONSTRAINT fk_engagement_convention_id FOREIGN KEY (convention_id) REFERENCES convention (id) ON DELETE RESTRICT,
    CONSTRAINT fk_engagement_cree_par_id FOREIGN KEY (cree_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT,
    CONSTRAINT fk_engagement_modifie_par_id FOREIGN KEY (modifie_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE activite_suivi (
    id INTEGER NOT NULL,
    convention_id INTEGER NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('MOBILITE', 'STAGE', 'PROJET', 'EVENEMENT')),
    date_activite DATE NOT NULL,
    description TEXT,
    nb_beneficiaires INTEGER NOT NULL DEFAULT 0 CHECK (nb_beneficiaires >= 0),
    date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cree_par_id INTEGER,
    date_modification TIMESTAMP,
    modifie_par_id INTEGER,
    PRIMARY KEY (id),
    CONSTRAINT fk_activite_suivi_convention_id FOREIGN KEY (convention_id) REFERENCES convention (id) ON DELETE RESTRICT,
    CONSTRAINT fk_activite_suivi_cree_par_id FOREIGN KEY (cree_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT,
    CONSTRAINT fk_activite_suivi_modifie_par_id FOREIGN KEY (modifie_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE alerte (
    id INTEGER NOT NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('ECHEANCE_CONVENTION', 'ENGAGEMENT_EN_RETARD')),
    date_declenchement DATE NOT NULL,
    etat VARCHAR(10) NOT NULL DEFAULT 'OUVERTE' CHECK (etat IN ('OUVERTE', 'TRAITEE')),
    convention_id INTEGER,
    engagement_id INTEGER,
    PRIMARY KEY (id),
    CONSTRAINT fk_alerte_convention_id FOREIGN KEY (convention_id) REFERENCES convention (id) ON DELETE RESTRICT,
    CONSTRAINT fk_alerte_engagement_id FOREIGN KEY (engagement_id) REFERENCES engagement (id) ON DELETE RESTRICT,
    CONSTRAINT ck_alerte_cible CHECK ((convention_id IS NULL AND engagement_id IS NOT NULL) OR (convention_id IS NOT NULL AND engagement_id IS NULL))
);

CREATE TABLE parametre (
    cle VARCHAR(50) NOT NULL,
    valeur VARCHAR(200) NOT NULL,
    date_modification TIMESTAMP,
    modifie_par_id INTEGER,
    PRIMARY KEY (cle),
    CONSTRAINT fk_parametre_modifie_par_id FOREIGN KEY (modifie_par_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE TABLE journal_modification (
    id INTEGER NOT NULL,
    table_concernee VARCHAR(40) NOT NULL,
    enregistrement_id INTEGER NOT NULL,
    action VARCHAR(10) NOT NULL CHECK (action IN ('CREATION', 'MODIFICATION', 'SUPPRESSION', 'VALIDATION')),
    champ VARCHAR(50),
    ancienne_valeur TEXT,
    nouvelle_valeur TEXT,
    auteur_id INTEGER NOT NULL,
    date_operation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_journal_modification_auteur_id FOREIGN KEY (auteur_id) REFERENCES utilisateur (id) ON DELETE RESTRICT
);

CREATE INDEX idx_convention_statut_fin ON convention (statut, date_fin);
CREATE INDEX idx_convention_type ON convention (type_convention_id);
CREATE INDEX idx_convention_responsable ON convention (responsable_suivi_id);
CREATE INDEX idx_partenaire_pays ON partenaire (pays);
CREATE INDEX idx_engagement_convention ON engagement (convention_id, echeance);
CREATE INDEX idx_journal_cible ON journal_modification (table_concernee, enregistrement_id);
