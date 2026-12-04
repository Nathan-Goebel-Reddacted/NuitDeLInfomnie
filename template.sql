CREATE DATABASE IF NOT EXISTS `NDI_data`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `NDI_data`;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prénom VARCHAR(100) NOT NULL,
    anniversaire DATE,
    mail VARCHAR(255) NOT NULL UNIQUE,
    téléphone VARCHAR(30),
    password_hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE tag (
    `Id` INT AUTO_INCREMENT PRIMARY KEY,
    `Tag` VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE `Bibliothèque` (
    id INT AUTO_INCREMENT PRIMARY KEY,
    `idTag` INT NULL,
    nom VARCHAR(150) NOT NULL,
    description TEXT,
    CONSTRAINT fk_bibliotheque_tag
        FOREIGN KEY (`idTag`)
        REFERENCES tag (`Id`)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;