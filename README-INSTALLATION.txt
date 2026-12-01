BARAKA — INSTALLATION GITHUB → CLOUDFLARE

IMPORTANT
- Tu n’as pas à modifier le code dans l’éditeur Cloudflare.
- Extrais cette archive avant l’envoi : GitHub ne décompresse pas un ZIP déposé dans le dépôt.
- Le déploiement automatique démarre seulement si le dépôt GitHub est déjà relié au Worker Cloudflare et si la branche suivie est bien « principal ».

FICHIERS
- Worker.js et wrangler.toml à la racine.
- Tous les fichiers du dossier public restent dans public/.
- Le Worker s’appelle baraka-ai et son fichier d’entrée est Worker.js (W majuscule).

REMPLACER LES FICHIERS SUR GITHUB
1. Télécharge ce ZIP et extrais-le dans l’application Fichiers / Mes fichiers.
2. Ouvre ton dépôt GitHub et sélectionne la branche « principal ».
3. Choisis Add file (Ajouter un fichier) > Upload files (Importer des fichiers).
4. Importe les fichiers extraits en conservant la structure : Worker.js et wrangler.toml à la racine ; les fichiers du dossier public dans public/.
5. Sur téléphone, l’import d’un dossier entier n’est pas toujours proposé. Si ton sélecteur ne permet pas de garder le dossier public/, n’envoie surtout pas son contenu à la racine. Il faudra faire l’import depuis un ordinateur ou demander à une personne de confiance de conserver cette structure.
6. Ajoute un message de commit, par exemple « Mise à jour BARAKA », puis valide Commit changes.
7. Attends la fin du déploiement Cloudflare relié à GitHub. Si rien ne démarre, la liaison du dépôt ou la branche suivie doit être vérifiée dans les réglages Cloudflare. Ne colle pas le code dans l’éditeur Cloudflare.

MAWAQIT
- L’utilisateur final peut ouvrir MAWAQIT, chercher sa mosquée, puis copier le lien de la page et l’enregistrer dans Baraka. Le lien est mémorisé localement sur cet appareil.
- Pour afficher les horaires directement dans Baraka, il faut un lien iframe officiel fourni par MAWAQIT ou la mosquée.
- L’API MAWAQIT est privée et non accessible publiquement ; cette version ne contourne pas cette restriction.
- Référence officielle : https://help.mawaqit.net/fr/articles/11991838-puis-je-utiliser-votre-api

LIMITES À CONNAÎTRE
- Les notes, tâches et projets restent enregistrés localement sur l’appareil ; pas de synchronisation automatique entre appareils dans cette version.
- Les horaires calculés par géolocalisation sont indicatifs. Pour les horaires exacts d’une mosquée, privilégie sa page ou son widget MAWAQIT.
- Les vérifications de syntaxe ne prouvent pas à elles seules que Workers AI fonctionne en production. Le binding AI, la disponibilité du modèle et les limites du compte Cloudflare doivent être confirmés après déploiement.
