# Checo Server

Serveur web Checo pour Debian. Version **0.1.5**.

## Nouveautés 0.1.5
- Commande système `checo` utilisable depuis n'importe quel dossier SSH.
- Administration : `status`, `start`, `stop`, `restart`, `logs`, `info`, `version`.
- `checo update` récupère la branche `main` du dépôt GitHub, installe la version publiée et redémarre le service.
- Sauvegarde locale de `/opt/checo` avant mise à jour et restauration en cas d'échec d'installation ou de démarrage.
- Tableau de bord avec navigation vers l'espace « Specialist AI ».
- Logo SVG fourni utilisé dans l'en-tête et comme favicon.
- Code frontend organisé dans `static/css/` et `static/js/`.
- Installation de l'ensemble des ressources statiques (SVG, CSS, JavaScript).
- Sélecteur de langue français / anglais, anglais par défaut.
- Surveillance des ressources rafraîchie toutes les 10 secondes ; moyennes CPU, RAM et GPU affichées sur les graphiques.
- URL du dépôt et branche configurables dans `/etc/checo/checo.conf`.

## Installation Debian 12/13

Connectez-vous en root (le prompt ressemble à `root@checo-server:~#`) ou utilisez `sudo` depuis un compte autorisé.

```bash
apt update
apt install -y git
git clone https://github.com/MurffyThinky/Checo_Server.git
cd Checo_Server
chmod +x install.sh
./install.sh
```

L'installation configure le service systemd `checo`, activé au démarrage, ainsi que la commande `/usr/local/bin/checo`.

## Commandes SSH

```bash
checo help
checo status
checo info
checo version
checo logs
checo restart
checo stop
checo start
checo update
```

`checo update` télécharge la dernière version de la branche `main`. Il faut donc publier les changements sur GitHub avant de lancer la commande. L'opération nécessite les droits administrateur ; sur une installation sans `sudo`, exécutez-la depuis une session root.

## Accès web

Sur le serveur, obtenez son adresse avec :

```bash
hostname -I
```

Depuis un appareil du réseau : `http://ADRESSE_IP:8765`.

Avec VirtualBox en NAT, configurez une redirection TCP du port hôte 8765 vers le port invité 8765, puis ouvrez `http://127.0.0.1:8765` depuis le PC hôte.

## Mise à jour depuis une installation 0.1.1 existante

Une fois les fichiers 0.1.5 publiés sur la branche `main`, mettez à jour une seule fois manuellement depuis le dossier local du dépôt :

```bash
git pull --ff-only
./install.sh
```

Cette étape installe la commande `checo`. Ensuite, les mises à jour suivantes se feront avec :

```bash
checo update
```

Si l'installation initiale 0.1.1 ne conserve pas de dépôt Git local, ne lancez pas `git pull` depuis `/root` : la commande doit être exécutée dans le dossier cloné. Pour la migration 0.1.5, clonez le dépôt dans un dossier de travail, puis lancez `install.sh`.

## Dépannage

```bash
systemctl status checo
journalctl -u checo -n 100 --no-pager
checo logs
```

## Configuration

Fichier : `/etc/checo/checo.conf`

```bash
CHECO_REPO="https://github.com/MurffyThinky/Checo_Server.git"
CHECO_BRANCH="main"
CHECO_PORT="8765"
```

La commande de mise à jour suit la branche configurée. L'interface écoute actuellement sur le port 8765 ; changer `CHECO_PORT` nécessite aussi d'adapter le service systemd et les règles réseau.

## Limites et sécurité
- La détection CPU/RAM/disque utilise `psutil`.
- GPU NVIDIA détaillé nécessite que `nvidia-smi` soit accessible depuis Debian. VirtualBox peut ne pas exposer le GPU physique.
- Pas encore d'authentification ni de HTTPS : ne publiez pas directement le port 8765 sur Internet.
- La restauration automatique couvre les fichiers applicatifs et le redémarrage du service ; elle ne constitue pas encore une sauvegarde transactionnelle de la base système ou des dépendances Python.

## Désinstallation

```bash
systemctl disable --now checo
rm -f /etc/systemd/system/checo.service /usr/local/bin/checo
systemctl daemon-reload
rm -rf /opt/checo
```

Les données de `/var/lib/checo` et la configuration `/etc/checo` sont conservées.

Version : `0.1.5`


## Version 0.1.5

- Replaced the header mark with a white, single-colour seated-cat silhouette.
- Reduced system status polling to once every 10 seconds to limit monitoring overhead.
- Added browser-side CPU and RAM usage history charts, retaining up to 10 minutes of samples.
- Added a GPU usage history chart when GPU telemetry is available; virtualized or unsupported GPUs are clearly reported as unavailable.


## Version 0.1.5

- Uses the supplied Checo SVG logo in the dashboard and as the browser favicon.
- Refines the dashboard layout and navigation.
- Adds a dedicated Specialist AI placeholder page for future development.
- Renames the main page to Dashboard / Tableau de bord.
- Displays the average CPU, RAM and GPU usage across the samples currently held in the browser chart history.
