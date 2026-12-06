## PocketPad 1.2.1 — plus stable

| Fichier | Pour |
| --- | --- |
| `PocketPad-Android.apk` | Le téléphone-manette (Android 7+, Bluetooth : Android 9+) |
| `PocketPad-TV.apk` | Android TV / Google TV : jeux du PC sur la TV, en direct |
| `PocketPad-Hub-Setup.exe` | Le PC Windows 10/11 : installateur (pilote ViGEmBus et pare-feu inclus) |
| `PocketPad-Hub-Portable.exe` | Le PC Windows : version portable sans installation |

## Démarrage rapide

1. Installez **PocketPad Hub** sur le PC et acceptez le pilote **ViGEmBus**.
2. Téléphone : installez `PocketPad-Android.apk`, choisissez votre manette, touchez **Wi-Fi** : le PC apparaît tout seul.
3. TV : installez `PocketPad-TV.apk`, choisissez le PC, puis **Bureau** ou un jeu : l'écran du PC s'affiche en direct.

Chaque manette (téléphone, TV, Bluetooth) apparaît dans Windows comme une vraie **manette Xbox 360** : GTA V, Forza, EA FC, Elden Ring et tous les jeux qui acceptent une manette la reconnaissent.

## Stabilité (1.2.1)

- **Plus de touche bloquée** : si le Wi-Fi coupe en pleine action, le PC relâche les touches et les sticks en 1,5 s (au lieu de 10 s).
- **Une coupure ne débranche plus la manette** : le PC garde sa place pendant 20 s, et le téléphone ou la TV qui revient la retrouve sans que le jeu voie la manette disparaître.
- **Reconnexion automatique** : en cours de partie, le téléphone et la TV réessaient sans limite, et tout de suite quand le réseau revient ou quand l'application repasse au premier plan. Une connexion muette est repérée en 6 s.
- **Code PIN à 6 chiffres** pour l'accès depuis Internet, avec blocage progressif après 5 erreurs. Le code à 4 chiffres d'une version précédente est remplacé automatiquement : relisez-le dans le Hub.
- **Plus d'écran blanc** : des réglages abîmés sont corrigés au démarrage, et une erreur d'affichage propose Recharger, Revenir à la manette d'origine ou Réinitialiser.
- Tests automatiques étendus à chaque compilation : coupures réseau, reconnexion, code PIN, protocole, et parcours complets dans Chrome (touches, éditeur).

## Nouveautés de la 1.2

- **Créer sa manette** : placez chaque touche où vous voulez sur l'écran du téléphone et à la taille voulue (glisser, pincer, aimantation), puis enregistrez autant de dispositions que vous voulez.
- Modèles de départ **Classique**, **Course** et **Vide** ; touches supplémentaires L3 / R3 et pavé tactile.
- Les touches gardent l'aspect de la vraie manette choisie, pour les 6 manettes et leurs 11 coloris.
- Changement de disposition depuis la vitrine (**Disposition**) ou en jeu (bouton grille du menu).

## Déjà dans la 1.1

- Nouveaux rendus des manettes, propres et vus de face, et sticks analogiques réalistes.
- Vibrations réglables séparément : touches et jeu (intensité, essai).
- Bibliothèque de jeux dans le Hub (Steam, Epic, Rockstar, ajout manuel) et lancement depuis la TV.
- Diffusion de l'écran et du son vers la TV (WebRTC, H.264, débit adaptatif pour les réseaux faibles).
- Manettes branchées sur la TV transmises au PC ; mode souris pour piloter le bureau.
- Relais Bluetooth : le téléphone appairé en Bluetooth devient aussi une manette Xbox 360.

Les applications ne sont pas signées par un éditeur reconnu : Windows SmartScreen peut demander « Informations complémentaires › Exécuter quand même ».
