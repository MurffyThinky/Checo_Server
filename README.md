# Checo Server

Prototype initial de Checo Server : une interface web grise et minimaliste, servie par une application Python/FastAPI. Cette première version sert uniquement à vérifier que l'installation, le service et l'accès réseau fonctionnent.

## Fonctionnalités actuelles

- Interface web accessible depuis un navigateur.
- Indicateurs : connexion navigateur, installation, service Checo et réseau.
- Affichage de la version, du port, des adresses IP détectées et du temps de fonctionnement de la machine.
- Actualisation automatique des états toutes les 10 secondes.
- Service `systemd` activé au démarrage de Debian.

## Prérequis

- Debian 12 ou Debian 13 (architecture x86-64 ou ARM64).
- Accès administrateur (`sudo`).
- Connexion Internet lors de l'installation pour télécharger Python et les dépendances.
- Git installé.

## Installation sur Debian

### 1. Installer Git

```bash
sudo apt update
sudo apt install -y git
```

### 2. Télécharger le dépôt

Remplacez `UTILISATEUR` par le nom du compte GitHub ou l'organisation qui héberge le dépôt.

```bash
git clone https://github.com/UTILISATEUR/checo-server.git
cd checo-server
```

### 3. Installer Checo

```bash
sudo chmod +x install.sh
sudo ./install.sh
```

Le script installe les dépendances, crée l'utilisateur système `checo`, installe l'application dans `/opt/checo`, puis configure et démarre le service `checo`.

Le service est activé automatiquement au démarrage de Debian. Il reste donc disponible après fermeture de la session SSH ou redémarrage de la machine.

### 4. Accéder à l'interface

Sur le serveur, récupérer l'adresse IP :

```bash
hostname -I
```

Depuis un autre ordinateur du même réseau, ouvrir :

```text
http://ADRESSE_IP_DU_SERVEUR:8765
```

Exemple : `http://192.168.1.50:8765`

Si un pare-feu est actif, autorisez le port TCP 8765 uniquement depuis le réseau local. Exemple avec UFW (à adapter à votre sous-réseau) :

```bash
sudo ufw allow from 192.168.1.0/24 to any port 8765 proto tcp
```

## Vérifier le service

```bash
sudo systemctl status checo
```

Suivre les journaux en direct :

```bash
sudo journalctl -u checo -f
```

Vérifier l'API :

```bash
curl http://127.0.0.1:8765/api/health
```

## Mettre à jour Checo

Depuis le dossier cloné :

```bash
git pull --ff-only
sudo ./install.sh
```

Le script réinstalle les fichiers et redémarre le service. Les données persistantes futures devront être conservées dans `/var/lib/checo`, qui n'est pas remplacé lors d'une mise à jour.

## Désinstaller

Depuis le dossier du dépôt :

```bash
sudo chmod +x uninstall.sh
sudo ./uninstall.sh
```

La désinstallation retire le service et les fichiers de l'application. Le dossier `/var/lib/checo` est conservé.

## Réseau et sécurité

Par défaut, Checo écoute sur `0.0.0.0:8765` pour être accessible depuis les autres appareils du réseau. **Cette première version ne possède pas encore d'authentification ni de chiffrement HTTPS.** Ne publiez pas directement le port 8765 sur Internet. Utilisez-le uniquement sur un réseau de confiance, ou placez-le derrière un VPN / reverse proxy HTTPS avec authentification avant tout accès distant.

## Structure

```text
checo-server/
├── app.py
├── static/
│   └── index.html
├── requirements.txt
├── install.sh
├── update.sh
├── uninstall.sh
└── README.md
```

## Licence

À définir avant publication publique du dépôt.
