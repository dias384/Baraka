BARAKA — INSTALLATION ET CONFIGURATION

ARCHITECTURE
- Worker.js : API Baraka IA et service des fichiers statiques.
- wrangler.toml : configuration Cloudflare Workers.
- public/ : application web, interface, styles, manifeste et service worker.
- Le dépôt utilise la branche main.

DÉPLOIEMENT CLOUDFLARE
1. Le dépôt GitHub doit être relié au projet Cloudflare Workers.
2. La commande de déploiement doit utiliser le fichier wrangler.toml à la racine.
3. Vérifier que le projet Cloudflare dispose du binding Workers AI nommé AI.
4. La configuration Wrangler déclare les fichiers statiques de public/ via le binding ASSETS.
5. Après chaque mise à jour de main, vérifier le déploiement dans Cloudflare.

VÉRIFICATIONS
- Le workflow GitHub Actions vérifie les fichiers essentiels, la syntaxe JavaScript, le manifeste PWA, l'icône et les bindings Wrangler.
- Ce workflow est un contrôle qualité ; il ne déploie pas lui-même sur Cloudflare.
- L'endpoint GET /api/health indique si le binding AI est présent.
- Un test réel de conversation est nécessaire pour confirmer que le modèle répond en production.

FONCTIONNALITÉS
- Notes, tâches et projets : stockés localement dans le navigateur.
- Les données locales ne sont pas synchronisées entre appareils.
- Assistant IA : seuls les messages envoyés volontairement dans la discussion sont transmis au Worker.
- Horaires de prière : option facultative ; aucune position n'est demandée avant activation. Les horaires calculés doivent être vérifiés auprès de la mosquée locale.
- MAWAQIT : lien de mosquée mémorisé localement. L'affichage intégré nécessite un lien de widget officiel fourni par MAWAQIT ou la mosquée.

CONFIDENTIALITÉ ET SÉCURITÉ
- Ne place aucune clé API, aucun mot de passe ni secret dans les fichiers du dépôt.
- Les secrets et autorisations Cloudflare doivent rester dans les paramètres sécurisés du compte.
- Ne pas envoyer de données personnelles ou sensibles dans la discussion IA.
