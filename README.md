# UrbanChain — Smart City Blockchain DApp

Application décentralisée (DApp) de gestion des signalements urbains sur blockchain, permettant le suivi transparent des incidents citoyens, la gestion municipale, l'historique complet des actions et l'importation par lot de données.

## Démonstration Vidéo

La vidéo complète de démonstration est disponible sur YouTube :

- **Lien de la vidéo :** [Voir la démonstration UrbanChain sur YouTube](https://youtu.be/sR2UjXDPF-A)

## Fonctionnalités Principales

- **Connexion Wallet :** Connexion au portefeuille MetaMask sur le réseau local Hardhat (`http://127.0.0.1:8545`, Chain ID `31337`).
- **Déclaration Citoyenne :** Création de nouveaux signalements urbains (identifiant, type, localisation, priorité, description, commentaire initial).
- **Gestion Municipale :** Affectation des équipes d'intervention et mise à jour des statuts des signalements.
- **Traçabilité & Historique :** Consultation de l'historique détaillé des opérations enregistrées.
- **Importation par Lot (CSV / Excel) :** Importation rapide de signalements via **SheetJS (`xlsx`)**.

## Architecture du Projet

- `backend/` : Smart contracts Solidity, configuration et scripts Hardhat, tests.
- `frontend/` : Interface web développée avec React, Vite, `ethers.js` et `xlsx`.

## Installation et Lancement
### 1. Backend (Hardhat)

```bash
cd backend
npm install
npx hardhat node
```

Dans un second terminal (depuis `backend/`) pour déployer le contrat :

```bash
npx hardhat run scripts/deploy.js --network localhost
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Configurer **MetaMask** sur le réseau local `[http://127.0.0.1:8545](http://127.0.0.1:8545)` (Chain ID : `31337`) afin d'interagir avec la DApp.
