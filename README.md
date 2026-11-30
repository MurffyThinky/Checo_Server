# Checo Server

Serveur web Checo pour Debian. Version **0.1.9**.

## Nouveautés 0.1.7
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

Une fois les fichiers 0.1.7 publiés sur la branche `main`, mettez à jour une seule fois manuellement depuis le dossier local du dépôt :

```bash
git pull --ff-only
./install.sh
```

Cette étape installe la commande `checo`. Ensuite, les mises à jour suivantes se feront avec :

```bash
checo update
```

Si l'installation initiale 0.1.1 ne conserve pas de dépôt Git local, ne lancez pas `git pull` depuis `/root` : la commande doit être exécutée dans le dossier cloné. Pour la migration 0.1.7, clonez le dépôt dans un dossier de travail, puis lancez `install.sh`.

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

Version : `0.1.7`


## Version 0.1.7

- Replaced the header mark with a white, single-colour seated-cat silhouette.
- Reduced system status polling to once every 10 seconds to limit monitoring overhead.
- Added browser-side CPU and RAM usage history charts, retaining up to 10 minutes of samples.
- Added a GPU usage history chart when GPU telemetry is available; virtualized or unsupported GPUs are clearly reported as unavailable.


## Version 0.1.7

- Uses the supplied Checo SVG logo in the dashboard and as the browser favicon.
- Refines the dashboard layout and navigation.
- Adds a dedicated Specialist AI placeholder page for future development.
- Renames the main page to Dashboard / Tableau de bord.
- Displays the average CPU, RAM and GPU usage across the samples currently held in the browser chart history.


## Base AI and Ollama

Checo Server 0.1.7 adds a Base AI manager to the Dashboard.

- Ollama can be installed from the web interface on Debian.
- Checo recommends a Qwen3 model based on detected RAM and GPU VRAM.
- Supported starter models: `qwen3:0.6b`, `qwen3:1.7b`, `qwen3:4b`, `qwen3:8b`, and `qwen3:14b`.
- Model downloads show progress and are performed through the local Ollama API.
- Specialist AI navigation is unlocked after a downloaded base model is selected.

Ollama references:
- Official Linux installation: https://ollama.com/download/linux
- Qwen3 model library: https://ollama.com/library/qwen3
- Local API documentation: https://docs.ollama.com/api

The first Checo installation/update still requires an administrator to run the installer. After that, Ollama installation and model management are available in the web dashboard.

Ollama installation downloads and executes the official Linux installer from `https://ollama.com/install.sh`; the Debian server therefore needs internet access. Checo uses a root-owned helper and a restricted sudoers rule for the install/start actions. Do not expose the Checo web interface directly to an untrusted public network.

Model recommendations are estimates, not performance guarantees. Actual memory use depends on quantization, context length, concurrent workloads, and CPU/GPU support.


## v0.1.7 — Base AI setup refinements

- Ollama is now installed automatically when the Checo service starts if it is missing.
- The Base AI panel shows a single live Ollama state: not installed, installation in progress, or installed.
- Stale installation progress is cleared as soon as the Ollama binary is detected.
- The manual Ollama installation and refresh controls have been removed from the dashboard.
- The Base AI requirement warning is displayed until a base model is selected.
- The recommended model is clearly identified as Checo's hardware-based recommendation; it is not presented as an endorsement by external professionals.
- The recommended model download action is highlighted in green.
- A downloaded model can be selected, replaced, or deselected at any time.
- The recommended model is automatically selected after its download if no other base model is currently selected.
- Download progress disappears when the transfer finishes; the model card switches to its downloaded/selection state.


## Nouveautés 0.1.8 — Désinstallation des modèles et d'Ollama

- Chaque modèle Qwen3 téléchargé possède maintenant une action **Uninstall / Désinstaller**.
- La suppression d'un modèle demande une confirmation explicite.
- Si le modèle supprimé était le modèle de base sélectionné, Checo efface automatiquement cette sélection et verrouille à nouveau l'accès à Specialist AI.
- Le téléchargement en cours bloque la suppression d'un modèle afin d'éviter une opération concurrente.
- Un bouton permet de désinstaller Ollama depuis le tableau de bord, avec confirmation explicite.
- La désinstallation d'Ollama arrête et désactive son service systemd, supprime son unité systemd et son exécutable, puis retire son compte système.
- Checo mémorise cette désinstallation volontaire et ne réinstalle pas Ollama automatiquement au prochain redémarrage. Un bouton **Reinstall Ollama / Réinstaller Ollama** apparaît alors dans le tableau de bord.
- **Les fichiers des modèles téléchargés sont volontairement conservés sur le disque** lors de la désinstallation d'Ollama. Supprime les modèles individuellement depuis Checo avant de désinstaller Ollama si tu souhaites aussi libérer cet espace.
- Le téléchargement en cours bloque la désinstallation d'Ollama.
- Les actions privilégiées passent par le gestionnaire root Checo et des règles sudoers limitées aux commandes nécessaires.

### Désinstaller des modèles

Dans Dashboard → Base AI model, utilise **Uninstall** sur la carte du modèle téléchargé. Confirme l'action dans la fenêtre du navigateur.

### Désinstaller Ollama

Dans Dashboard → Base AI model, utilise **Uninstall Ollama** puis confirme. Checo reste installé et continue de fonctionner ; seul le moteur local Ollama est retiré. La désinstallation volontaire est mémorisée : Ollama ne sera pas réinstallé automatiquement. Le bouton **Reinstall Ollama** permet de relancer son installation depuis l'interface.

Version : `0.1.8`


## v0.1.9 — Specialist AI workspace and Ollama recovery

### Ollama reliability
- Startup recovery now distinguishes the Ollama executable, its systemd service and the local HTTP API.
- If the Ollama executable exists but the service is stopped, Checo requests a service start automatically.
- Added a Dashboard action to start/repair Ollama when the API is unreachable.
- The privileged manager can recreate a missing `ollama.service` unit when the executable is present, then enable and start it.
- The status API exposes `service_active`, `service_state` and `api_reachable` separately.

### Specialist AI — first workspace
- Added persistent specialist profiles based on the currently selected and installed base model.
- A profile includes a name, purpose, role/expertise, target audience, communication tone, rules/limitations, expected output format and working instructions.
- Added a specialist list and a dedicated workspace with Chat, Library, Learn, MCP actions and Profile sections.
- Added a text-based knowledge library with categories, search, browsing and deletion.
- Added a local chat powered by Ollama's `/api/chat` endpoint. The specialist profile and library entries are included in the system context.
- Chat history is stored on the Checo server.
- A specialist uses the base model it was created with. That model must remain installed to chat with that specialist.

### Important technical scope
This release does **not** fine-tune model weights or train a new neural network. The first implementation creates a specialist through its profile (system instructions) and supplies library content as context to the base model. This is a simple context-injection prototype, not yet a retrieval-augmented generation (RAG) pipeline: there is no document parsing, chunking, embeddings, vector database, ranking or source citations yet. Those capabilities belong in the future Learn/Library iterations.

MCP is currently a planned workspace only. No MCP server can be connected and no external action can be executed in v0.1.9.

### Update
From an existing Debian installation, publish the release to the configured GitHub branch and run:

```bash
checo update
```

Then reload the browser with `Ctrl + F5`.

Version: `0.1.9`
