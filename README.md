# MISSION PRÉPA — application installable

Application PWA pour Ethan (coach) et Louis (élève), avec authentification, séances, bilans et synchronisation temps réel via Supabase.

## Ce qui fonctionne dans ce projet
- Interface mobile installable sur iPhone et Android (PWA).
- Comptes e-mail / mot de passe.
- Ethan publie les séances.
- Louis consulte les séances et envoie ses bilans (note de difficulté, douleur, commentaire).
- Les listes se mettent à jour en temps réel via Supabase Realtime.
- Notifications navigateur lorsque l'application est ouverte et qu'une nouvelle séance/un bilan arrive.

## Ce qui reste à configurer avant utilisation réelle
Le projet n'est pas encore hébergé et n'a pas de base Supabase associée. Il faut créer le projet Supabase, renseigner `config.js`, exécuter `supabase.sql`, puis héberger le dossier en HTTPS. Les notifications push lorsque l'application est fermée nécessitent en plus un service Web Push (VAPID + endpoint serveur) ; elles ne sont pas activées par ce prototype.

## Mise en route
1. Crée un projet sur https://supabase.com/ et garde l'URL du projet et la clé `anon`/publishable.
2. Dans Supabase > SQL Editor, exécute tout le fichier `supabase.sql`.
3. Dans Authentication > Providers > Email, active Email. Pour tester rapidement, tu peux désactiver la confirmation d'e-mail ; sinon confirme chaque adresse reçue.
4. Dans `config.js`, remplace `SUPABASE_URL` et `SUPABASE_ANON_KEY`.
5. Héberge ce dossier sur un hébergeur statique HTTPS (par ex. Netlify, Vercel ou Cloudflare Pages). Ne l'ouvre pas directement en `file://`.
6. Ouvre l'URL sur chaque téléphone et crée les comptes : `coach` pour Ethan, `student` pour Louis. Si la confirmation e-mail est activée, confirme l'adresse puis connecte-toi. Le profil est créé automatiquement à l'inscription par le déclencheur SQL.
7. Sur iPhone : Safari > Partager > Sur l'écran d'accueil. Sur Android : Chrome > Installer l'application.

## Important
- Le premier compte coach doit être créé par une personne de confiance. La politique SQL ci-dessus suppose un espace privé à deux, mais l'inscription publique avec choix du rôle n'est pas un système d'invitation sécurisé. Pour une vraie mise en production, désactive l'inscription libre après création des deux comptes et ajoute une invitation contrôlée.
- Le code fourni est un socle fonctionnel, pas un service déjà déployé. Aucun compte, mot de passe, URL de base ou notification distante n'est créé automatiquement.
- Ne publie jamais la clé `service_role` côté navigateur.
