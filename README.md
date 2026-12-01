# BARAKA

BARAKA est un espace personnel minimaliste pour capturer des idées, organiser des tâches et avancer sur des projets, avec un assistant IA facultatif.

## Fonctionnalités actuelles

- Notes, tâches et projets stockés localement dans le navigateur.
- Tableau de bord, éléments récents et suggestions locales.
- Assistant IA via Cloudflare Workers AI et le modèle `@cf/google/gemma-4-26b-a4b-it`.
- Premier cycle agent avec outils : consulter l'espace personnel partagé pour un message, proposer une note, une tâche ou un projet.
- Les propositions de création restent en attente : l'utilisateur doit appuyer sur **Ajouter** pour modifier ses données locales.
- Le partage des notes, tâches et projets est désactivé par défaut et doit être autorisé séparément pour chaque message.
- Horaires de prière facultatifs, calculés par AlAdhan après autorisation de géolocalisation ; vérifier les horaires auprès de la mosquée locale.
- Lien MAWAQIT facultatif, dictée vocale si prise en charge par le navigateur, sauvegarde et restauration locales.
- Base PWA avec manifeste et service worker.

## Architecture

- `public/index.html`, `public/style.css`, `public/app.js` : application web.
- `Worker.js` : routes `/api/health` et `/api/chat`, appel Workers AI et orchestration simple des outils.
- `wrangler.toml` : configuration du Worker et des assets statiques.
- `.github/workflows/installer-baraka.yml` : vérifications de base sur chaque push et pull request.

Le cycle agent actuel est volontairement borné à trois étapes d'appel d'outils par requête. Il prépare des actions locales mais ne peut pas modifier les données du navigateur côté serveur.

## Confidentialité et limites

- Notes, tâches et projets restent dans le stockage local du navigateur ; ils ne sont pas synchronisés entre appareils.
- L'historique de conversation est conservé uniquement en mémoire vive de la page et disparaît après actualisation.
- Les messages envoyés à l'assistant sont transmis à Cloudflare Workers AI. Le contexte personnel n'est ajouté à une requête que si la case de partage est cochée pour ce message.
- Les propositions d'ajout nécessitent une action explicite dans l'interface.
- Il n'y a pas encore de mémoire durable côté serveur, d'agenda externe connecté, ni de rappels fiables en arrière-plan.
- Les sujets religieux importants doivent être vérifiés auprès de sources reconnues et de personnes qualifiées ; l'assistant ne remplace pas un savant ou un imam.
- Ne stocke pas de mots de passe, données bancaires ou informations très sensibles dans l'application.

## Déploiement Git natif

Le dépôt utilise Cloudflare Workers Builds pour déployer automatiquement la branche `main`, sans stocker de token Cloudflare dans GitHub Actions.

Configuration unique requise : dans Cloudflare, ouvrir le Worker `baraka-ai`, puis **Settings > Builds > Connect** et autoriser l'application Cloudflare à accéder au dépôt GitHub `dias384/Baraka`. Sélectionner la branche `main`, le répertoire racine `/`, et la commande de déploiement `npx wrangler deploy`. Workers Builds génère et gère son propre token de déploiement.

Après cette connexion initiale, chaque push sur `main` déclenche le déploiement automatiquement. Les secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` ne sont plus nécessaires dans GitHub Actions.

Le workflow GitHub `Vérifier BARAKA` conserve les contrôles de qualité (fichiers, syntaxe JavaScript et configuration Wrangler) ; il ne tente plus un déploiement externe avec un secret invalide.

## Développement

Après modification, vérifier au minimum la syntaxe JavaScript, la configuration Wrangler, les fichiers PWA et le fonctionnement réel des routes API après déploiement.

