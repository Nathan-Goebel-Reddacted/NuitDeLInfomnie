CREATE DATABASE "NDI_data"
    ENCODING 'UTF8';
\c "NDI_data"

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prénom VARCHAR(100) NOT NULL,
    anniversaire DATE,
    mail VARCHAR(255) NOT NULL UNIQUE,
    téléphone VARCHAR(30)
);

CREATE TABLE tag (
    "Id" SERIAL PRIMARY KEY,
    "Tag" VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE "Bibliothèque" (
    "idTag" INT,
    nom VARCHAR(150) NOT NULL,
    description TEXT,
    CONSTRAINT fk_bibliotheque_tag
        FOREIGN KEY ("idTag")
        REFERENCES tag ("Id")
        ON DELETE SET NULL
        ON UPDATE CASCADE
);