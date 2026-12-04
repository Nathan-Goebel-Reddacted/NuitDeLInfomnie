-- L'entrypoint MySQL exécute ce script sans --default-character-set ; sans ceci
-- les identifiants accentués (prénom, téléphone, Bibliothèque) cassent (ERROR 1064).
SET NAMES utf8mb4;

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

CREATE TABLE emergency_zone (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    label VARCHAR(150) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE emergency_number (
    id INT AUTO_INCREMENT PRIMARY KEY,
    zone_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    number VARCHAR(30) NOT NULL,
    position INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_emergency_number_zone
        FOREIGN KEY (zone_id)
        REFERENCES emergency_zone (id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO emergency_zone (id, code, label) VALUES
    (1, 'default', 'International / Europe'),
    (2, 'france', 'France');

INSERT INTO emergency_number (zone_id, name, number, position) VALUES
    (1, 'Urgences (Europe, GSM)', '112', 1),
    (2, 'Urgences européennes', '112', 1),
    (2, 'SAMU (urgence médicale)', '15', 2),
    (2, 'Pompiers', '18', 3),
    (2, 'Police / Gendarmerie', '17', 4),
    (2, 'Urgences sourds et malentendants (SMS/fax)', '114', 5),
    (2, 'Secours en mer', '196', 6);

CREATE TABLE protocol (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    keywords JSON NOT NULL,
    steps JSON NOT NULL,
    warnings JSON NOT NULL
) ENGINE=InnoDB;

INSERT INTO protocol (slug, title, keywords, steps, warnings) VALUES
    ('hemorragie', 'Hémorragie — saignement abondant', '["hemorragie", "saignement", "sang", "saigne", "plaie", "coupure"]', '["Appelle les secours (112) ou fais-les appeler.", "Comprime directement la plaie avec un tissu propre, de toute ta force.", "Allonge la victime, maintiens la compression sans relâcher.", "Si un objet est planté dans la plaie, ne le retire pas : comprime autour.", "Couvre la victime pour la garder au chaud."]', '["Ne retire jamais un objet enfoncé. Ne desserre pas la compression pour regarder."]'),
    ('inconscience', 'Personne inconsciente qui respire', '["inconscient", "inconscience", "evanoui", "evanouissement", "pls", "ne repond pas"]', '["Vérifie qu''elle respire : regarde, écoute, sens pendant 10 secondes.", "Si elle respire, place-la en position latérale de sécurité (sur le côté).", "Appelle les secours (112 / 15) immédiatement.", "Surveille sa respiration en continu jusqu''à l''arrivée des secours."]', '["Si elle ne respire pas ou plus, passe au protocole d''arrêt cardiaque."]'),
    ('arret_cardiaque', 'Arrêt cardiaque — la personne ne respire plus', '["arret cardiaque", "ne respire plus", "respire pas", "rcp", "massage cardiaque", "reanimation"]', '["Appelle les secours (112 / 15) et demande un défibrillateur (DAE).", "Mains au centre de la poitrine, bras tendus.", "Comprime fort et vite : 5 à 6 cm de profondeur, 100 à 120 compressions par minute.", "Ne t''arrête pas avant l''arrivée des secours ou d''un DAE.", "Si un DAE est disponible, allume-le et suis ses instructions vocales."]', '["Un massage imparfait vaut mieux que pas de massage. Ne t''interromps pas."]'),
    ('brulure', 'Brûlure', '["brulure", "brule", "feu", "ebouillante", "echaude"]', '["Refroidis la brûlure à l''eau tempérée (15-25°C) pendant 15 à 20 minutes.", "Retire ce qui serre (bagues, montre) avant que ça gonfle.", "Couvre d''un linge propre et non pelucheux.", "Appelle les secours si la brûlure est étendue, profonde, au visage ou chez un enfant."]', '["Ne perce pas les cloques. N''applique ni glace, ni corps gras, ni pommade."]'),
    ('hypothermie', 'Hypothermie — exposition au froid', '["froid", "hypothermie", "gele", "gelee", "frissons", "neige"]', '["Mets la personne à l''abri du vent et de l''humidité.", "Isole-la du sol (branchages, sac, vêtements).", "Enlève les vêtements mouillés, enveloppe-la dans du sec et une couverture.", "Réchauffe progressivement le tronc ; si elle est consciente, donne une boisson chaude sucrée.", "Appelle les secours si elle est confuse, somnolente ou ne frissonne plus."]', '["Ne réchauffe pas brutalement les extrémités. Pas d''alcool."]'),
    ('eau_potable', 'Rendre de l''eau potable', '["eau", "boire", "potable", "potabiliser", "soif", "deshydratation"]', '["Récupère l''eau la plus claire possible ; filtre-la à travers un tissu si elle est trouble.", "Porte-la à ébullition franche pendant au moins 1 minute (3 minutes en altitude).", "À défaut de feu, utilise des pastilles de purification en respectant le temps d''attente.", "Laisse refroidir et conserve dans un contenant propre."]', '["L''ébullition ne retire pas les produits chimiques. Évite les eaux stagnantes proches de pollution."]'),
    ('orientation', 'S''orienter sans GPS', '["orientation", "orienter", "perdu", "repere", "reperer", "direction", "nord", "boussole"]', '["Si tu es perdu, arrête-toi : rester sur place facilite les recherches.", "Le soleil se lève à l''est et se couche à l''ouest ; à midi il est au sud (hémisphère nord).", "Avec une montre à aiguilles, pointe la petite aiguille vers le soleil : le sud est à mi-chemin entre elle et midi.", "Repère un point haut pour voir des repères (route, rivière, ligne électrique).", "Signale ta présence : trois signaux (sifflet, lumière, feu) espacés régulièrement = appel au secours."]', '["Suivre une rivière vers l''aval mène souvent vers des habitations, mais fatigue et refroidit."]');

CREATE TABLE resource (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    lat DECIMAL(9, 6) NOT NULL,
    lng DECIMAL(9, 6) NOT NULL,
    zone VARCHAR(50),
    source VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE protocol_source (
    id INT AUTO_INCREMENT PRIMARY KEY,
    protocol_id INT NOT NULL,
    url VARCHAR(500) NOT NULL,
    title VARCHAR(255),
    fetched_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_protocol_source_protocol
        FOREIGN KEY (protocol_id)
        REFERENCES protocol (id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE incident (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(50) NOT NULL,
    description TEXT,
    zone VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'ouvert',
    lat DECIMAL(9, 6),
    lng DECIMAL(9, 6),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE conversation (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_id VARCHAR(64) NOT NULL UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE message (
    id INT AUTO_INCREMENT PRIMARY KEY,
    conversation_id INT NOT NULL,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_message_conversation
        FOREIGN KEY (conversation_id)
        REFERENCES conversation (id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE audience_daily (
    `day` DATE NOT NULL,
    `page` VARCHAR(40) NOT NULL,
    `views` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (`day`, `page`)
) ENGINE=InnoDB;