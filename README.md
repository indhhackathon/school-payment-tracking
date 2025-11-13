# PaySchool - Système de Gestion des Paiements Scolaires

PaySchool est une application web moderne conçue pour aider les écoles marocaines à gérer les paiements de scolarité, suivre les impayés et automatiser la communication avec les parents via WhatsApp.

## 🌟 Fonctionnalités Principales

### 📊 Tableau de Bord
- Vue d'ensemble financière complète
- Statistiques en temps réel (élèves actifs, factures, revenus)
- Alertes pour les paiements en retard
- Identification des élèves à risque

### 👨‍🎓 Gestion des Élèves
- Enregistrement complet des informations élèves et parents
- Profils détaillés avec historique complet
- Import en masse via fichiers Excel/CSV
- Recherche et filtrage avancés
- Suivi des soldes et paiements

### 💰 Gestion des Factures
- Génération automatique des factures mensuelles
- Suivi du statut (en attente, payée, en retard)
- Enregistrement des paiements avec reçus
- Historique complet des transactions
- Calcul automatique des soldes

### 💬 Intégration WhatsApp
- Envoi automatique des factures aux parents
- Rappels avant échéance
- Notifications de retard de paiement
- Confirmations de paiement
- Historique complet des communications
- Templates de messages personnalisables

### 🤖 Automatisation
- Vérifications quotidiennes automatiques
- Identification des factures dues/en retard
- Envoi automatique des rappels
- Logs détaillés des exécutions
- Configuration flexible des fréquences

### ⚙️ Paramètres et Configuration
- Configuration de l'école
- Paramètres financiers (frais de scolarité par défaut, jour d'échéance)
- Configuration des rappels automatiques
- Personnalisation des templates WhatsApp
- Gestion des utilisateurs avec rôles (Admin/Staff)

## 🚀 Installation et Déploiement

### Prérequis
- Node.js 18+ et npm
- PostgreSQL 14+
- Git

### Installation Locale

1. **Cloner le dépôt**
```bash
git clone <repository-url>
cd school-payment-tracking
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configurer la base de données**

Créez une base de données PostgreSQL:
```bash
createdb payschool
```

4. **Configurer les variables d'environnement**

Copiez le fichier `.env.example` vers `.env`:
```bash
cp .env.example .env
```

Modifiez `.env` avec vos paramètres:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/payschool"
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"
```

5. **Initialiser la base de données**
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

6. **Lancer l'application**
```bash
npm run dev
```

L'application sera accessible sur `http://localhost:3000`

### Comptes de Démonstration

Après le seed, vous pouvez vous connecter avec:
- **Admin**: admin@payschool.ma / admin123
- **Staff**: staff@payschool.ma / staff123

## 📦 Structure du Projet

```
payschool/
├── prisma/
│   ├── schema.prisma          # Schéma de la base de données
│   └── seed.ts                # Données de démo
├── src/
│   ├── app/
│   │   ├── api/               # Routes API
│   │   │   ├── students/      # API élèves
│   │   │   ├── invoices/      # API factures
│   │   │   ├── payments/      # API paiements
│   │   │   ├── whatsapp/      # API WhatsApp
│   │   │   ├── settings/      # API paramètres
│   │   │   └── automation/    # API automatisation
│   │   ├── dashboard/         # Pages du dashboard
│   │   │   ├── students/      # Gestion élèves
│   │   │   ├── invoices/      # Gestion factures
│   │   │   ├── messages/      # Historique messages
│   │   │   └── settings/      # Paramètres
│   │   └── login/             # Page de connexion
│   ├── components/
│   │   └── ui/                # Composants UI réutilisables
│   ├── lib/
│   │   ├── services/          # Services métier
│   │   │   ├── invoice-service.ts
│   │   │   ├── whatsapp-service.ts
│   │   │   └── automation-service.ts
│   │   ├── prisma.ts          # Client Prisma
│   │   ├── auth.ts            # Configuration NextAuth
│   │   └── utils.ts           # Utilitaires
│   └── types/                 # Types TypeScript
├── cron-setup.js              # Configuration des tâches planifiées
└── package.json
```

## 🔄 Automatisation des Rappels

### Configuration avec Cron (Linux/Mac)

1. Démarrez le serveur cron:
```bash
node cron-setup.js
```

2. Ou configurez une tâche cron système:
```bash
crontab -e
```

Ajoutez:
```
0 8 * * * cd /path/to/payschool && node -e "fetch('http://localhost:3000/api/automation/check-reminders', {method: 'POST'})"
```

### Configuration avec PM2

1. Installez PM2:
```bash
npm install -g pm2
```

2. Démarrez l'application:
```bash
pm2 start npm --name "payschool" -- start
```

3. Configurez le cron:
```bash
pm2 start cron-setup.js --name "payschool-cron"
```

4. Sauvegardez la configuration:
```bash
pm2 save
pm2 startup
```

## 📱 Intégration WhatsApp

### WhatsApp Business API

Le système est préconfiguré pour s'intégrer avec l'API WhatsApp Business. Pour l'activer:

1. **Obtenez vos credentials WhatsApp**
   - Inscrivez-vous à WhatsApp Business API
   - Ou utilisez un fournisseur tiers (Twilio, MessageBird, etc.)

2. **Configurez dans les paramètres**
   - Allez dans Paramètres > WhatsApp
   - Activez WhatsApp
   - Personnalisez vos templates de messages

3. **Implémentation du service**

Le fichier `src/lib/services/whatsapp-service.ts` contient la logique d'envoi.

Pour utiliser l'API officielle, remplacez la fonction `simulateWhatsAppSend` par:

```typescript
// Exemple avec Twilio
import twilio from 'twilio'

const client = twilio(accountSid, authToken)

async function sendViaWhatsApp(phoneNumber: string, message: string) {
  await client.messages.create({
    from: 'whatsapp:+14155238886',
    to: `whatsapp:${phoneNumber}`,
    body: message
  })
}
```

## 📊 Import d'Élèves en Masse

### Format du Fichier Excel/CSV

Le fichier doit contenir les colonnes suivantes:

| Colonne | Type | Requis | Description |
|---------|------|--------|-------------|
| firstName | Texte | Oui | Prénom de l'élève |
| lastName | Texte | Oui | Nom de l'élève |
| dateOfBirth | Date | Non | Date de naissance |
| grade | Texte | Non | Classe (6ème, 5ème, etc.) |
| studentId | Texte | Non | ID personnalisé |
| parentName | Texte | Oui | Nom du parent |
| parentPhone | Texte | Oui | Téléphone (+212...) |
| parentEmail | Email | Non | Email du parent |
| secondaryPhone | Texte | Non | Téléphone secondaire |
| monthlyTuition | Nombre | Oui | Frais mensuels (MAD) |
| notes | Texte | Non | Notes diverses |

### Exemple de Fichier

```csv
firstName,lastName,grade,parentName,parentPhone,monthlyTuition
Ahmed,Alami,6ème,Mohammed Alami,+212600111111,1500
Fatima,Benjelloun,5ème,Aicha Benjelloun,+212600222222,1500
```

## 🔐 Sécurité et Permissions

### Rôles Utilisateurs

**Administrateur (ADMIN)**
- Accès complet au système
- Gestion des utilisateurs
- Création des factures mensuelles
- Modification des paramètres
- Suppression d'élèves

**Personnel (STAFF)**
- Gestion des élèves
- Enregistrement des paiements
- Envoi de messages WhatsApp
- Consultation des données

### Bonnes Pratiques

1. **Changez le secret NextAuth en production**
```env
NEXTAUTH_SECRET="generate-a-long-random-string-here"
```

2. **Utilisez HTTPS en production**
3. **Configurez des sauvegardes automatiques de la base de données**
4. **Limitez l'accès aux variables d'environnement**
5. **Activez les logs d'audit pour tracer les actions**

## 🛠️ Développement

### Scripts Disponibles

```bash
npm run dev          # Démarre le serveur de développement
npm run build        # Compile l'application pour la production
npm run start        # Démarre le serveur de production
npm run lint         # Vérifie le code avec ESLint
npm run db:generate  # Génère le client Prisma
npm run db:push      # Synchronise le schéma avec la base de données
npm run db:studio    # Ouvre l'interface Prisma Studio
npm run db:seed      # Remplit la base de données avec des données de démo
```

### Technologies Utilisées

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Prisma ORM
- **Base de données**: PostgreSQL
- **Authentification**: NextAuth.js
- **UI**: Radix UI, Shadcn/UI
- **Validation**: Zod
- **Messages**: WhatsApp Business API
- **Scheduling**: node-cron

## 📈 Déploiement en Production

### Option 1: Vercel (Recommandé pour Next.js)

1. Poussez votre code sur GitHub
2. Connectez votre dépôt à Vercel
3. Configurez les variables d'environnement
4. Déployez automatiquement

### Option 2: VPS (Ubuntu/Debian)

1. **Installez Node.js et PostgreSQL**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs postgresql
```

2. **Clonez et configurez l'application**
```bash
git clone <repository-url>
cd school-payment-tracking
npm install
npm run build
```

3. **Configurez PostgreSQL**
```bash
sudo -u postgres createdb payschool
sudo -u postgres createuser payschool_user
```

4. **Configurez Nginx comme reverse proxy**
```nginx
server {
    listen 80;
    server_name votre-domaine.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

5. **Utilisez PM2 pour gérer le processus**
```bash
pm2 start npm --name "payschool" -- start
pm2 startup
pm2 save
```

## 🐛 Dépannage

### Problème: Erreur de connexion à la base de données
**Solution**: Vérifiez que PostgreSQL est démarré et que `DATABASE_URL` est correct dans `.env`

### Problème: Les messages WhatsApp ne sont pas envoyés
**Solution**: Vérifiez que WhatsApp est activé dans les paramètres et que les templates sont configurés

### Problème: Les rappels automatiques ne fonctionnent pas
**Solution**: Assurez-vous que le cron job est correctement configuré et en cours d'exécution

## 📝 Support et Contribution

Pour signaler un bug ou demander une fonctionnalité, ouvrez une issue sur GitHub.

## 📄 Licence

Ce projet est sous licence MIT.

## 👥 Auteurs

Développé pour les écoles marocaines avec ❤️

---

**Version**: 1.0.0
**Date**: 2024
