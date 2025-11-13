# Guide de Déploiement PaySchool

Ce guide détaille les étapes de déploiement de PaySchool en production.

## Prérequis

- Un serveur Ubuntu 20.04+ ou Debian 11+
- Un nom de domaine pointant vers votre serveur
- Accès SSH root ou sudo
- PostgreSQL 14+
- Node.js 18+
- Nginx

## Étape 1: Préparation du Serveur

### 1.1 Mise à jour du système
```bash
sudo apt update && sudo apt upgrade -y
```

### 1.2 Installation de Node.js 18
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version  # Vérifiez la version
```

### 1.3 Installation de PostgreSQL
```bash
sudo apt install postgresql postgresql-contrib -y
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 1.4 Installation de Nginx
```bash
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 1.5 Installation de PM2 (gestionnaire de processus)
```bash
sudo npm install -g pm2
```

## Étape 2: Configuration de la Base de Données

### 2.1 Créer la base de données et l'utilisateur
```bash
sudo -u postgres psql
```

Dans le shell PostgreSQL:
```sql
CREATE DATABASE payschool;
CREATE USER payschool_user WITH ENCRYPTED PASSWORD 'votre_mot_de_passe_fort';
GRANT ALL PRIVILEGES ON DATABASE payschool TO payschool_user;
\q
```

### 2.2 Autoriser les connexions locales
Éditez `/etc/postgresql/14/main/pg_hba.conf`:
```bash
sudo nano /etc/postgresql/14/main/pg_hba.conf
```

Ajoutez:
```
local   payschool   payschool_user   md5
```

Redémarrez PostgreSQL:
```bash
sudo systemctl restart postgresql
```

## Étape 3: Déploiement de l'Application

### 3.1 Créer un utilisateur dédié
```bash
sudo adduser --disabled-password --gecos "" payschool
sudo su - payschool
```

### 3.2 Cloner le dépôt
```bash
cd ~
git clone <votre-repository-url> app
cd app
```

### 3.3 Installer les dépendances
```bash
npm install
```

### 3.4 Configurer les variables d'environnement
```bash
nano .env
```

Contenu du fichier `.env`:
```env
# Base de données
DATABASE_URL="postgresql://payschool_user:votre_mot_de_passe_fort@localhost:5432/payschool"

# NextAuth
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="https://votre-domaine.com"

# WhatsApp (optionnel)
WHATSAPP_API_KEY=""
WHATSAPP_PHONE_NUMBER=""

# Application
NODE_ENV="production"
```

### 3.5 Initialiser la base de données
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### 3.6 Compiler l'application
```bash
npm run build
```

## Étape 4: Configuration de PM2

### 4.1 Démarrer l'application avec PM2
```bash
pm2 start npm --name "payschool" -- start
```

### 4.2 Démarrer le cron job
```bash
pm2 start cron-setup.js --name "payschool-cron"
```

### 4.3 Configurer le démarrage automatique
```bash
pm2 startup
pm2 save
```

### 4.4 Vérifier le statut
```bash
pm2 status
pm2 logs payschool
```

## Étape 5: Configuration de Nginx

### 5.1 Créer la configuration Nginx
```bash
sudo nano /etc/nginx/sites-available/payschool
```

Contenu:
```nginx
server {
    listen 80;
    server_name votre-domaine.com www.votre-domaine.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Augmenter les limites pour l'upload de fichiers
    client_max_body_size 10M;
}
```

### 5.2 Activer le site
```bash
sudo ln -s /etc/nginx/sites-available/payschool /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Étape 6: Configuration SSL avec Let's Encrypt

### 6.1 Installer Certbot
```bash
sudo apt install certbot python3-certbot-nginx -y
```

### 6.2 Obtenir un certificat SSL
```bash
sudo certbot --nginx -d votre-domaine.com -d www.votre-domaine.com
```

Suivez les instructions interactives.

### 6.3 Renouvellement automatique
```bash
sudo certbot renew --dry-run
```

Le renouvellement automatique est déjà configuré via un cron job.

## Étape 7: Configuration du Pare-feu

### 7.1 Configurer UFW
```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

## Étape 8: Sauvegardes Automatiques

### 8.1 Créer un script de sauvegarde
```bash
sudo nano /usr/local/bin/backup-payschool.sh
```

Contenu:
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/payschool"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Sauvegarde de la base de données
sudo -u postgres pg_dump payschool > $BACKUP_DIR/payschool_$DATE.sql

# Compression
gzip $BACKUP_DIR/payschool_$DATE.sql

# Supprimer les sauvegardes de plus de 30 jours
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

echo "Backup completed: payschool_$DATE.sql.gz"
```

Rendre le script exécutable:
```bash
sudo chmod +x /usr/local/bin/backup-payschool.sh
```

### 8.2 Configurer un cron job pour les sauvegardes
```bash
sudo crontab -e
```

Ajoutez:
```
0 2 * * * /usr/local/bin/backup-payschool.sh
```

## Étape 9: Monitoring et Logs

### 9.1 Voir les logs de l'application
```bash
pm2 logs payschool
pm2 logs payschool-cron
```

### 9.2 Monitoring avec PM2
```bash
pm2 monit
```

### 9.3 Configurer PM2 Web Dashboard (optionnel)
```bash
pm2 install pm2-server-monit
```

## Étape 10: Mises à Jour

### 10.1 Script de mise à jour
Créez un script `/home/payschool/update.sh`:
```bash
#!/bin/bash
cd /home/payschool/app

# Sauvegarder la base de données
/usr/local/bin/backup-payschool.sh

# Récupérer les dernières modifications
git pull origin main

# Installer les dépendances
npm install

# Migrer la base de données si nécessaire
npm run db:generate
npm run db:push

# Recompiler
npm run build

# Redémarrer l'application
pm2 restart payschool

echo "Application updated successfully!"
```

Rendre le script exécutable:
```bash
chmod +x /home/payschool/update.sh
```

### 10.2 Effectuer une mise à jour
```bash
./update.sh
```

## Étape 11: Sécurité Additionnelle

### 11.1 Désactiver l'accès root SSH
```bash
sudo nano /etc/ssh/sshd_config
```

Modifier:
```
PermitRootLogin no
PasswordAuthentication no
```

Redémarrer SSH:
```bash
sudo systemctl restart sshd
```

### 11.2 Installer Fail2Ban
```bash
sudo apt install fail2ban -y
sudo systemctl start fail2ban
sudo systemctl enable fail2ban
```

### 11.3 Configurer les permissions
```bash
chmod 600 /home/payschool/app/.env
```

## Résolution de Problèmes

### L'application ne démarre pas
```bash
pm2 logs payschool --lines 100
```

### Erreur de connexion à la base de données
```bash
sudo -u postgres psql -c "SELECT 1 FROM pg_database WHERE datname='payschool'"
```

### Nginx ne peut pas se connecter à l'application
```bash
sudo nginx -t
sudo systemctl status nginx
netstat -tulpn | grep 3000
```

### Les rappels automatiques ne fonctionnent pas
```bash
pm2 logs payschool-cron
pm2 restart payschool-cron
```

## Checklist Post-Déploiement

- [ ] L'application est accessible via HTTPS
- [ ] Les certificats SSL sont configurés et se renouvellent automatiquement
- [ ] La base de données est sauvegardée quotidiennement
- [ ] PM2 redémarre l'application en cas de crash
- [ ] Les logs sont surveillés
- [ ] Le pare-feu est configuré
- [ ] Les rappels automatiques fonctionnent
- [ ] Les comptes de démonstration ont été modifiés ou supprimés
- [ ] Le secret NextAuth a été changé
- [ ] Les sauvegardes sont testées et fonctionnelles

## Support

Pour toute question ou problème, consultez la documentation principale ou ouvrez une issue sur GitHub.
