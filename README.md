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

## Déploiement

Le Worker utilise Cloudflare Workers avec une liaison Workers AI nommée `AI` et des assets statiques dans `public/`. Le workflow GitHub vérifie le code puis déploie automatiquement la branche `main` avec `cloudflare/wrangler-action@v4`. Le déploiement exige deux secrets Actions dans le dépôt :

- `CLOUDFLARE_ACCOUNT_ID` : identifiant brut du compte Cloudflare.
- `CLOUDFLARE_API_TOKEN` : token API Cloudflare brut, sans préfixe `Bearer `, espaces ajoutés ni guillemets.

Le token doit avoir le droit **Edit Cloudflare Workers** sur le compte qui héberge le Worker `baraka-ai`. Le workflow teste le token via l'API Cloudflare sans jamais afficher sa valeur, puis lance `wrangler deploy`. Ne place jamais ces secrets dans Git, le code ou les logs.

## Développement

Après modification, vérifier au minimum la syntaxe JavaScript, la configuration Wrangler, les fichiers PWA et le fonctionnement réel des routes API après déploiement.

