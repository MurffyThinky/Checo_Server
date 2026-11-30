# Checo Server

Checo Server is the headless Debian edition of Checo. It runs as a systemd service and provides a browser-based dashboard and local AI specialist workspace.

**Current version: 0.2.0**

## What's new in 0.2.0

### Ollama lifecycle
- Uninstall Ollama now removes its systemd service, executable, service account, model store and local Ollama data directories.
- Checo itself and its specialist profiles / knowledge libraries are preserved.
- The user can reinstall Ollama from the Dashboard. The install helper recreates the service when needed.

### Specialist AI workspace
- Multiple independent conversations per specialist, each with its own persistent history.
- Existing 0.1.9 conversation history is migrated into a first conversation automatically.
- Conversations can be created, renamed and deleted.
- The knowledge Library is the shared documentation base for a specialist, available from every conversation.
- Library entries record reliability and optional software/version applicability.
- Learn can ingest public web pages and YouTube transcripts when available.
- Learn supports TXT, Markdown, CSV, JSON, code, PDF and image uploads.
- PDF extraction uses PyMuPDF. Image understanding uses an installed vision-capable Ollama model when available; otherwise Tesseract OCR extracts visible text.
- Uploaded video files can be sampled into frames with ffmpeg and described by a vision model; audio is not transcribed in this release.
- Specialist Profile is editable and includes an MCP capability-scope description.
- MCP execution is not connected yet. The capability scope is guidance for future tool planning, not an active permission system.

### Reliability labels
- **Authoritative / verified**: official documentation or a source explicitly assessed as authoritative.
- **Valid method / one approach**: a useful demonstrated method that is not necessarily the only valid method.
- **Unverified**: not yet assessed; the specialist should not present it as established fact.

The optional version field records applicability such as `Unreal Engine 5.8.4`. Checo does not yet infer compatibility or automatically reconcile node changes between engine versions; version labels are provided to the model as provenance metadata.

## Install on Debian 12 / 13

Run as root:

```bash
apt update
apt install -y git
git clone https://github.com/MurffyThinky/Checo_Server.git
cd Checo_Server
chmod +x install.sh
./install.sh
```

The installer installs Python dependencies, Tesseract OCR and ffmpeg, creates the `checo` system user and configures `checo.service` to start automatically at boot.

## Commands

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

After the initial installation, publish releases to the configured GitHub branch and update with `checo update`.

## Access

On Debian:

```bash
hostname -I
```

Open `http://SERVER_IP:8765` from a computer on the network. With VirtualBox NAT, forward host TCP port `8765` to guest TCP port `8765`, then open `http://127.0.0.1:8765` on the host.

## Ollama management

Ollama is installed automatically by Checo unless the user has explicitly uninstalled it. To remove it, use Dashboard → Base AI → Uninstall Ollama. This deletes downloaded model data too. To reinstall, use the Dashboard's Reinstall Ollama action.

Checo data such as specialist profiles, chat histories and knowledge libraries is stored separately under `/var/lib/checo` and is not removed by Ollama uninstall.

## Learn processing support and limitations

- Web pages: extracts visible HTML text. Local/private network URLs are blocked.
- YouTube: imports an available transcript; videos without accessible captions cannot be transcribed.
- PDF: text extraction; scanned PDFs may require OCR and are not OCR-processed automatically in this release.
- Images: a vision-capable Ollama model (for example a locally installed LLaVA or Qwen-VL model) is preferred. If none is installed, Tesseract can extract visible text but cannot explain visual meaning.
- Uploaded videos: ffmpeg samples up to eight frames; a vision model describes those frames. Audio transcription is not implemented yet.
- Audio files: not supported yet.
- Learn currently stores extracted content as library entries. It is not yet a full semantic RAG system: it uses lightweight keyword relevance to select a small number of entries, but has no chunking, embeddings, vector database, semantic ranking, deduplication or automated source verification.
- The base model is not fine-tuned. Specialist behavior comes from profile instructions and knowledge context supplied at inference time.

## Security notes

- No user authentication or HTTPS is configured by default. Do not expose port 8765 directly to the public Internet.
- Learn blocks local/private-network source URLs to reduce server-side request forgery risk.
- Imported pages and library text are treated as untrusted reference data, not system instructions.
- MCP is not active and cannot execute external actions in v0.2.0.

## Update

```bash
checo update
```

Then reload the browser with `Ctrl + F5`.

Version: `0.2.0`
