# HGGSP Swipe Cards — Thème 2 : Faire la guerre, faire la paix (PWA)

Application PWA interactive et minimaliste de révision du Baccalauréat HGGSP, inspirée des mécaniques de swipe de **Reigns**. Développée en **TypeScript strict** sans aucune dépendance UI externe (pur DOM), avec **Vite**, **Vitest**, et compatible **GitHub Pages** et **installation mobile**.

---

## 🎮 Architecture & Stack Technique

- **Langage :** TypeScript strict (`strict: true`).
- **Moteur & UI :** Pure TypeScript, state machine déterministe (`src/engine/`), manipulation directe du DOM et Pointer Events fluides avec CSS Variables (`src/ui/`). Zéro framework (pas de React/Vue/Svelte).
- **Outillage :** Vite (bundler & dev server), Vitest (tests unitaires).
- **PWA :** Manifest web, icônes SVG/PNG et Service Worker basique pour le mode hors-ligne et l'installation mobile ("Ajouter à l'écran d'accueil").
- **Déploiement :** Configuré pour GitHub Pages (`base: './'`).

---

## 🚀 Installation & Commandes

```bash
# 1. Installation des dépendances
npm install

# 2. Lancement du serveur de développement local
npm run dev

# 3. Exécution de la suite de tests unitaires (Vitest)
npm test

# 4. Build de production (génère le dossier dist/)
npm run build

# 5. Aperçu du build de production en local
npm run preview
```

---

## 📁 Structure du Projet

```text
swipe-cards/
├── .github/workflows/deploy.yml   # Workflow de déploiement GitHub Pages
├── public/
│   ├── manifest.webmanifest       # Configuration PWA
│   ├── sw.js                      # Service Worker (hors-ligne)
│   └── icons/                     # Icônes de l'application (SVG/PNG)
├── src/
│   ├── data/                      # Données du jeu (100 cartes HGGSP & glossaire)
│   ├── engine/                    # Moteur de jeu pur (state machine & règles)
│   ├── types/                     # Modélisation TypeScript (Gauge, Card, State)
│   ├── ui/                        # Couche de présentation DOM & Pointer Events
│   ├── App.css                    # Styles CSS modernes et contrastés
│   ├── index.css                  # Styles globaux et typographie Cinzel / Inter
│   └── main.ts                    # Point d'entrée de l'application
├── tests/                         # (ou src/utils/) Tests unitaires Vitest
└── README.md
```

---

## ⚖️ Modification de l'Équilibrage & Données

- Les données des 100 cartes et les questions du Thème 2 d'HGGSP se trouvent dans `src/data/hggsp_t2_guerre_paix_100.json`.
- Vous pouvez y ajuster les impacts sur les 4 jauges (`souverainete`, `cooperation`, `cohesion`, `durabilite`) pour modifier la difficulté ou rééquilibrer le jeu.

---

## 🚢 Déploiement sur GitHub Pages

Le projet est configuré avec `base: './'` dans `vite.config.ts`. Pour déployer :
1. Poussez le code sur votre dépôt GitHub.
2. Activez **GitHub Pages** dans les paramètres du dépôt (source : action GitHub ou branche `main` / dossier `dist`).
