# Mobile Hoop Game

**Hoop Rush** est un prototype de basket arcade pour mobile en HTML5 Canvas. Les graphismes sont originaux et générés par le code, sans images ni bibliothèques externes.

## Contrôles

1. Touche le ballon.
2. Glisse depuis le ballon vers le panier pour régler la direction et la puissance.
3. Relâche pour tirer.

Le jeu fonctionne aussi à la souris sur ordinateur.

## Fonctionnalités

- Panier fixe au niveau 1, puis de plus en plus rapide.
- Swishs, combos et bonus de niveau.
- Trois ballons par partie et record sauvegardé localement.
- Interface portrait adaptée aux écrans tactiles.
- Sons synthétisés et vibration sur les appareils compatibles.
- Manifeste web pour une expérience plein écran sur mobile.

## Lancer localement

### Aperçu sans installation

Télécharge `preview.html`, puis double-clique dessus. Cette version autonome contient le code, les styles et l’icône dans un seul fichier. Elle fonctionne dans Firefox ou Chrome **sans Python, sans Git et sans serveur local**.

### Sur Windows

Double-clique sur `jouer.bat` dans le dossier du jeu. Le lanceur démarre le serveur dans le bon dossier et ouvre automatiquement [la bêta locale](http://127.0.0.1:8083). Laisse la fenêtre ouverte pendant la partie et appuie sur **Ctrl + C** pour arrêter le serveur.

### Avec Python

Aucun build ni installation de dépendances n’est nécessaire. Avec Python 3 :

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Ouvre ensuite [le jeu local](http://127.0.0.1:8080). Pour jouer sur ton téléphone, déploie les fichiers statiques sur un hébergement HTTPS de ton choix.

## Vérifications

Avec Node.js 18 ou plus récent :

```bash
npm test
npm run check
npm run build:preview
```

## Structure

- `preview.html` : version autonome à ouvrir directement dans un navigateur.
- `index.html` : interface et écrans de jeu.
- `styles.css` : mise en page mobile.
- `jouer.bat` : lanceur Windows automatique.
- `scripts/build-preview.mjs` : génération du fichier autonome.
- `src/logic.js` : physique, détection des paniers et calcul du score.
- `src/game.js` : rendu Canvas, contrôles tactiles et boucle de jeu.
- `tests/logic.test.js` : tests unitaires de la logique.
