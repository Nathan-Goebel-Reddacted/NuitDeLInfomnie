import type { ReactNode } from 'react';
import { usePageTitle } from '../lib/usePageTitle';
import './LegalPages.css';

function LegalPage({ children }: { children: ReactNode }) {
  return (
    <main className="container legal-page">
      <article className="legal-page__content">{children}</article>
    </main>
  );
}

export function LegalNoticesPage() {
  usePageTitle('Mentions légales');

  return (
    <LegalPage>
      <p className="legal-page__draft">
        Brouillon incomplet — statut juridique et commune de l’éditeur à confirmer. L’URL publique
        fournie est en HTTP et l’API de statistiques n’est pas encore déployée.
      </p>
      <h1>Mentions légales</h1>
      <p>
        Ces informations concernent EpiVigile, un site d’information sur les risques liés aux
        voyages et aux secours. URL communiquée :{' '}
        <a href="http://202.61.237.78:81">http://202.61.237.78:81</a>.
      </p>

      <h2>Éditeur du site</h2>
      <p>
        Éditeur déclaré : <strong>ANTRE</strong>. Son statut juridique reste à préciser. Adresse
        communiquée : 4 rue du Dôme, 67000, Bas-Rhin, France ; commune à confirmer avant
        publication.
      </p>
      <p>
        Contact : <a href="mailto:leo.lienhard@epitech.eu">leo.lienhard@epitech.eu</a>.
      </p>

      <h2>Directeur de la publication</h2>
      <p>Léo Lienhard (aucune autre fonction précisée).</p>

      <h2>Hébergement</h2>
      <p>
        netcup, Emmy-Noether-Straße 10, 76131 Karlsruhe, Allemagne. Téléphone :{' '}
        <a href="tel:+4972175407550">+49 721 75407550</a>. La localisation exacte du centre de
        données doit être confirmée auprès de l’hébergeur.
      </p>

      <h2>Propriété intellectuelle et sources</h2>
      <p>
        Les données et illustrations affichées sont attribuées à leurs sources sur le site. La carte
        actuelle utilise des géométries locales et ne charge pas de fond cartographique externe. Les
        conditions et licences propres aux contenus s’appliquent.
      </p>
    </LegalPage>
  );
}

export function PrivacyPage() {
  usePageTitle('Politique de confidentialité');

  return (
    <LegalPage>
      <p className="legal-page__draft">
        Brouillon incomplet — le statut juridique et la commune de l’éditeur restent à confirmer. Le
        site public fourni est en HTTP ; l’API d’audience y répond actuellement HTTP 404. Le HTTPS
        doit être activé avant d’utiliser les formulaires de compte.
      </p>
      <h1>Politique de confidentialité</h1>
      <p>
        Cette page décrit les traitements d’EpiVigile d’après le code, sa configuration et les
        coordonnées fournies. Site public communiqué :{' '}
        <a href="http://202.61.237.78:81">http://202.61.237.78:81</a>. Contact pour les demandes
        relatives aux données : <a href="mailto:leo.lienhard@epitech.eu">leo.lienhard@epitech.eu</a>
        . Le responsable du traitement déclaré est ANTRE ; son statut juridique reste à confirmer.
      </p>

      <h2>Comptes utilisateurs</h2>
      <p>
        Si vous créez un compte, le site traite votre prénom, nom, adresse e-mail et mot de passe
        (conservé sous forme de hash). La date de naissance et le téléphone sont des champs
        facultatifs du profil. Ces données servent à créer et gérer le compte, sur la base de
        l’exécution du service demandé (RGPD, art. 6(1)(b)). Elles sont conservées tant que le
        compte existe puis supprimées lorsque le compte est supprimé. Vous pouvez demander la
        suppression à l’adresse de contact indiquée dans cette politique.
      </p>
      <p>
        Après connexion, le site utilise le cookie strictement nécessaire <code>auth_token</code>,
        limité au chemin <code>/api</code>, HTTP-only, SameSite=Lax, d’une durée maximale de 30
        minutes. Il sert uniquement à l’authentification et n’est pas utilisé pour la publicité ou
        l’audience.
      </p>

      <h2>Mesure d’audience</h2>
      <p>
        Lorsqu’une page publique prise en charge est consultée, le site envoie son nom de page à son
        propre serveur. Il conserve uniquement un compteur par page et par jour, sans cookie,
        identifiant de visiteur, empreinte du terminal ni historique individuel. Les compteurs sont
        supprimés lors des requêtes de mesure et de consultation dès qu’ils dépassent 25 mois. Les
        pages de connexion et d’inscription ne sont pas mesurées. L’adresse IP est nécessaire au
        transport réseau et peut être utilisée en mémoire par le dispositif de limitation du débit ;
        elle n’est pas enregistrée dans les statistiques. Les statistiques agrégées sont
        consultables sur la page publique « Statistiques ».
      </p>
      <p>
        Cette mesure n’accède à aucune information du terminal et n’y dépose aucun traceur. Elle ne
        requiert donc pas de consentement au titre de l’article 82 de la loi Informatique et
        Libertés. Elle est conçue pour ne produire que des compteurs agrégés, sans suivi inter-sites
        ni transmission des compteurs à un prestataire d’audience.
      </p>

      <h2>Journaux techniques et erreurs</h2>
      <p>
        Pour sécuriser et maintenir le service, les journaux techniques peuvent contenir la route
        demandée (qui peut contenir un identifiant de compte dans une route API), la méthode HTTP,
        le statut, la durée de la requête, le référent et le navigateur. En cas d’erreur frontale,
        le navigateur envoie au serveur un message, une pile d’erreur, l’URL sans paramètres et le
        navigateur. Les journaux n’incluent pas les adresses IP dans les champs enregistrés.
        L’adresse IP est aussi lue en mémoire par les limiteurs de débit, sans ajout aux journaux ni
        à la base de données. La configuration Loki du projet prévoit une conservation de 7 jours
        lorsque le service de journaux est activé. La configuration de production limite en plus les
        fichiers Docker à cinq fichiers de 10 Mo par conteneur ; cette rotation par taille ne fixe
        pas une durée maximale pour les journaux locaux. Base juridique : intérêt légitime à assurer
        la sécurité et le fonctionnement du site (RGPD, art. 6(1)(f)).
      </p>
      <p>
        L’hébergement communiqué est netcup, Emmy-Noether-Straße 10, 76131 Karlsruhe, Allemagne,
        téléphone +49 721 75407550. L’application et la base de données sont hébergées par netcup ;
        l’emplacement exact du centre de données reste à vérifier auprès de l’hébergeur.
      </p>

      <h2>Carte et services tiers</h2>
      <p>
        La carte visible utilise les géométries servies par le site et ne charge actuellement pas de
        tuiles externes. Le code contient des fonds Esri et OpenStreetMap, mais ils ne sont pas
        activés par la page de carte actuelle. Si un fond externe est activé à l’avenir, son
        fournisseur recevra les données réseau (dont l’adresse IP) et les coordonnées des tuiles
        demandées ; cette politique devra alors être mise à jour. Voir les politiques d’
        <a
          href="https://www.esri.com/en-us/privacy/privacy-statements/privacy-statement"
          target="_blank"
          rel="noreferrer"
        >
          Esri
        </a>{' '}
        et d’
        <a href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noreferrer">
          OpenStreetMap
        </a>
        .
      </p>
      <p>Aucun SDK social, lecteur vidéo externe ni police distante n’est chargé par le site.</p>
      <p>
        Les boutons Facebook et LinkedIn sont de simples liens. Aucun contenu ni traceur de ces
        réseaux n’est chargé avant un clic. En cliquant, vous quittez le site et le réseau choisi
        reçoit les données habituelles de votre visite.
      </p>
      <p>
        Les liens vers Wikimedia, l’OMS et les autres sources ne contactent ces sites qu’après un
        clic. L’assistant IA est désactivé par défaut dans la configuration de production. S’il est
        activé, le message et la réponse sont conservés dans la base du site et des services de
        recherche/pages externes peuvent être contactés ; les informations de ce paragraphe devront
        alors être complétées avec les prestataires et durées applicables.
      </p>

      <h2>Vos droits</h2>
      <p>
        Pour les données de compte, vous pouvez demander l’accès, la rectification, l’effacement, la
        limitation ou vous opposer à un traitement fondé sur l’intérêt légitime, dans les conditions
        du RGPD. Adressez votre demande à{' '}
        <a href="mailto:leo.lienhard@epitech.eu">leo.lienhard@epitech.eu</a>. Vous pouvez également
        introduire une réclamation auprès de la CNIL. Les compteurs d’audience agrégés ne permettent
        pas de retrouver ni d’isoler les visites d’une personne.
      </p>
      <p>
        Textes de référence :{' '}
        <a
          href="https://www.cnil.fr/fr/cookies-traceurs-que-dit-la-loi"
          target="_blank"
          rel="noreferrer"
        >
          cookies et traceurs (CNIL)
        </a>
        {' · '}
        <a
          href="https://www.cnil.fr/fr/solutions-pour-la-mesure-daudience"
          target="_blank"
          rel="noreferrer"
        >
          mesure d’audience (CNIL)
        </a>
        .
      </p>
    </LegalPage>
  );
}
