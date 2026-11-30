# Checo Server

Version 0.1.1 : serveur web FastAPI pour Debian avec état du service et détection dynamique des ressources matérielles utiles à l'IA.

## Nouveautés 0.1.1
- Séparation entre état de l'interface navigateur et accessibilité du backend/API.
- Signalement de la perte de communication backend.
- CPU : modèle, cœurs, fréquence, charge.
- RAM : total, disponible, utilisé, charge.
- GPU : NVIDIA via `nvidia-smi` (VRAM et utilisation) ; identification de secours via `lspci`.
- Stockage racine : total, libre, utilisé, charge.
- Système et architecture.
- Actualisation automatique toutes les 10 secondes.

## Installation Debian 12/13

Ces commandes supposent une session root (prompt `root@...#`). Avec un compte standard, utilisez `sudo` pour les commandes administrateur.

```bash
apt update
apt install -y git
git clone https://github.com/UTILISATEUR/checo-server.git
cd checo-server
chmod +x install.sh
./install.sh
```

Le script installe Python, crée l'utilisateur système `checo`, installe les fichiers dans `/opt/checo` et configure le service systemd. Celui-ci est activé au démarrage et reste actif après fermeture de SSH.

## Accès
Sur Debian : `hostname -I`
Depuis un autre appareil du réseau : `http://ADRESSE_IP:8765`.

Avec VirtualBox en NAT, créer une règle TCP du port hôte 8765 vers le port invité 8765, puis ouvrir `http://127.0.0.1:8765` sur le PC hôte.

## Contrôle
```bash
systemctl status checo
journalctl -u checo -f
```
Tester l'API :
```bash
python3 -c "from urllib.request import urlopen; print(urlopen('http://127.0.0.1:8765/api/health').read().decode())"
```

## Mise à jour
Depuis le dossier cloné :
```bash
git pull --ff-only
./install.sh
```
Ou :
```bash
chmod +x update.sh
./update.sh
```
En root, ne mettez pas `sudo`. Le script réinstalle les fichiers, les dépendances et redémarre le service. Conservez les futures données persistantes dans `/var/lib/checo`.

## Limites de détection
Les données CPU/RAM/disque sont lues depuis Debian via `psutil`. Les informations GPU NVIDIA détaillées nécessitent les pilotes NVIDIA et `nvidia-smi` accessibles depuis Debian. En secours, `lspci` peut identifier un contrôleur graphique, sans garantir l'accès à la VRAM ou à la charge GPU. Une VM peut masquer le GPU physique et ne présenter qu'un adaptateur virtuel. Les données affichées décrivent ce que Debian voit, pas nécessairement tout le matériel physique de l'hôte. Cette version ne teste pas encore CUDA, les capacités de calcul ou la compatibilité effective d'un modèle.

## Sécurité
Pas encore d'authentification ni de HTTPS. Ne publiez pas le port 8765 sur Internet. Utilisez un réseau de confiance ou un VPN / reverse proxy HTTPS authentifié.

## Désinstallation
En root :
```bash
./uninstall.sh
```
Le service et `/opt/checo` sont supprimés. `/var/lib/checo` est conservé.

## Fichiers
`app.py`, `static/index.html`, `requirements.txt`, `install.sh`, `update.sh`, `uninstall.sh`.

Version : `0.1.1`
