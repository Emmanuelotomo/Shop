# Foulée — Boutique E-commerce de Chaussures

Boutique en ligne moderne de chaussures pour Homme, Femme et Enfant, avec prix en FCFA, paiement sécurisé, gestion de panier, promotions et confirmation de commande en temps réel.

Site déployable sur **Vercel** ou **Cloudflare Pages**.

---

## 🚀 Fonctionnalités Principales

- **Catalogue Visuel Complet** :
  - Rubrique **Enfant** garnie de vraies photos dédiées (baskets à scratch, bottillons cuir, sandales d'été).
  - Rubrique **Homme** (derbies de ville, mocassins en suède, baskets rétro, bottines chelsea).
  - Rubrique **Femme** (escarpins nappa & nude, baskets pastel, bottines desert, sandales tressées).
  - Rubrique **Promotions** mise en avant avec des réductions immédiates (-20% à -40%).
- **Prix Revus à la Baisse** :
  - Modèles enfants à partir de 9 900 FCFA.
  - Baskets et chaussures adultes à partir de 16 500 FCFA.
  - Seuil de livraison offerte ajusté à 35 000 FCFA.
- **Espace Client & Inscription / Connexion** :
  - Formulaire complet à onglets pour **Se connecter** ou **Créer un compte** (`/connexion`).
  - Prise en charge de l'enregistrement avec Nom, E-mail, Téléphone, Mot de passe.
  - Connexion immédiate avec persistance de profil et session.
- **API de Confirmation de Commande** :
  - Endpoint serveur TanStack Start (`sendOrderConfirmationApi`).
  - Génération automatique de l'e-mail de confirmation détaillé (reçu HTML stylisé, récapitulatif des paires commandées, adresse, totaux).
  - Notification SMS / WhatsApp de suivi.
  - Bouton d'impression / téléchargement direct du reçu après commande.
- **Paiements & Livraison** :
  - Mobile Money (Wave, Orange, MTN, Moov), Carte bancaire et PayPal.
  - Modes de livraison standard, express et point relais.

---

## 💻 Lancement en Local

```bash
# 1. Installer les dépendances
npm install

# 2. Démarrer le serveur de développement
npm run dev

# 3. Lancer les tests unitaires
npm test

# 4. Compiler pour la production
npm run build
```

Le site est accessible sur `http://localhost:5173` (ou `http://localhost:3000`).

---

## 🌐 Déploiement sur Vercel (Étape par étape)

1. **Connecter le dépôt GitHub** :
   - Allez sur [Vercel](https://vercel.com) et cliquez sur **Add New... > Project**.
   - Importez ce dépôt.

2. **Paramètres de Build sur Vercel** :
   - **Framework Preset** : `Other` (ou laissez Vercel détecter automatiquement via `vercel.json`).
   - **Build Command** : `npm run build`
   - **Output Directory** : `.vercel/output/static` (géré automatiquement par Nitro).

3. **Variables d'Environnement** :
   Dans l'onglet **Settings > Environment Variables** de Vercel, ajoutez :
   - `VITE_SUPABASE_URL` = (Votre URL Supabase)
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = (Votre clé publique Supabase)
   - `SUPABASE_URL` = (Votre URL Supabase)
   - `SUPABASE_PUBLISHABLE_KEY` = (Votre clé publique Supabase)

4. **Déployer** :
   - Cliquez sur **Deploy**. Votre site Foulée est immédiatement en ligne avec HTTPS et CDN mondial !
"# Shop" 
