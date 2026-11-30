(() => {
  const $ = (id) => document.getElementById(id);
  const api = async (url, options={}) => {
    const response = await fetch(url, {cache:"no-store", ...options,
      headers:{"Content-Type":"application/json", ...(options.headers||{})}});
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || data.error || `HTTP ${response.status}`);
    return data;
  };

  let catalogue = [];
  let recommendation = null;
  let currentStatus = null;
  let selected = null;
  let language = localStorage.getItem("checo-language") || "en";
  let autoSelectAfterPull = null;
  let previousPullStatus = null;

  const tr = (en, fr) => language === "fr" ? fr : en;
  const setError = (message) => {
    const el=$("base-ai-error");
    if (el) { el.hidden=!message; el.textContent=message||""; }
  };
  const setBadge = (state, text) => {
    const badge=$("ollama-badge");
    if (badge) {
      badge.className=`engine-badge ${state}`;
      const label=$("ollama-state-label");
      if(label) label.textContent=text;
    }
  };
  const installedNames = () => new Set((currentStatus?.models||[]).map(m=>m.name));
  const renderHardware = () => {
    const host=$("hardware-summary");
    if(!host || !recommendation) return;
    const items=[
      [tr("Detected RAM","RAM détectée"),`${recommendation.total_ram_gb} GB`],
      [tr("Available RAM","RAM disponible"),`${recommendation.available_ram_gb} GB`],
      [tr("GPU VRAM","VRAM GPU"),recommendation.gpu_vram_gb ? `${recommendation.gpu_vram_gb} GB` : tr("Not detected","Non détectée")],
      [tr("Logical CPU cores","Cœurs CPU logiques"),recommendation.logical_cores]
    ];
    host.innerHTML=items.map(([label,value])=>`<span class="hardware-chip">${label}<strong>${value}</strong></span>`).join("");
    const rec=catalogue.find(m=>m.name===recommendation.recommended_model);
    $("recommendation-model").textContent=recommendation.recommended_model||"—";
    $("recommendation-text").textContent=rec
      ? (language==="fr" ? rec.description_fr : rec.description)
      : "";
  };

  const selectModel = async (model) => {
    setError("");
    try {
      const result=await api("/api/ollama/select",{
        method:"POST", body:JSON.stringify({model})
      });
      if(!result.ok) throw new Error(result.error);
      selected=result.selected_model||null;
      await load();
    } catch(e) { setError(e.message); }
  };

  const renderModels = () => {
    const host=$("model-grid");
    if(!host) return;
    const installed=installedNames();
    host.replaceChildren();

    catalogue.forEach(model=>{
      const isInstalled=installed.has(model.name);
      const isSelected=selected===model.name;
      const isRecommended=recommendation?.recommended_model===model.name;
      const card=document.createElement("article");
      card.className="model-card"+(isRecommended?" recommended":"")+(isSelected?" selected":"");

      const top=document.createElement("div"); top.className="model-card-top";
      const name=document.createElement("span"); name.className="model-name"; name.textContent=model.name; top.append(name);
      if(isRecommended){
        const tag=document.createElement("span");
        tag.className="model-reco-tag";
        tag.textContent=tr("CHECO PICK","CHOIX CHECO");
        top.append(tag);
      }
      card.append(top);

      const param=document.createElement("div");
      param.className="model-param";
      param.textContent=`${model.parameters} ${tr("parameters","paramètres")}`;
      card.append(param);

      const size=document.createElement("div");
      size.className="model-size";
      size.textContent=`${tr("Download","Téléchargement")} · ${model.size}`;
      card.append(size);

      const desc=document.createElement("div");
      desc.className="model-desc";
      desc.textContent=(language==="fr" ? model.description_fr : model.description) || model.description;
      card.append(desc);

      const ram=document.createElement("div");
      ram.className="model-param";
      ram.textContent=`${tr("Suggested RAM","RAM indicative")} · ${model.min_ram_gb} GB+ · ${tr("CPU threads","threads CPU")} ${model.min_logical_cores}+`;
      card.append(ram);

      if(isInstalled){
        const tag=document.createElement("span");
        tag.className="model-installed-tag";
        tag.textContent=tr("Downloaded","Téléchargé");
        card.append(tag);
      }

      const actions=document.createElement("div");
      actions.className="model-actions";
      const button=document.createElement("button");
      button.type="button";
      button.className="model-action";
      if(isSelected){
        button.classList.add("selected-action");
        button.textContent=tr("Deselect model","Désélectionner");
        button.addEventListener("click",()=>selectModel(null));
      } else if(isInstalled){
        button.classList.add("secondary");
        button.textContent=tr("Select this model","Sélectionner ce modèle");
        button.addEventListener("click",()=>selectModel(model.name));
      } else {
        button.textContent=isRecommended
          ? tr("Download recommended model","Télécharger le modèle conseillé")
          : tr("Download model","Télécharger le modèle");
        if(isRecommended) button.classList.add("recommended-action");
        button.disabled=!!currentStatus?.pull?.running;
        button.addEventListener("click",()=>pullModel(model.name));
      }
      actions.append(button);
      if(isInstalled){
        const remove=document.createElement("button");
        remove.type="button";
        remove.className="model-delete-action";
        remove.textContent=tr("Uninstall","Désinstaller");
        remove.disabled=!!currentStatus?.pull?.running;
        remove.addEventListener("click",()=>deleteModel(model.name));
        actions.append(remove);
      }
      card.append(actions);
      host.append(card);
    });
  };

  const deleteModel = async (model) => {
    const message=tr(
      `Delete the downloaded model "${model}" from this server? This cannot be undone.`,
      `Supprimer le modèle téléchargé "${model}" de ce serveur ? Cette action est irréversible.`
    );
    if(!window.confirm(message)) return;
    setError("");
    try{
      const result=await api("/api/ollama/delete",{
        method:"POST",body:JSON.stringify({model})
      });
      if(!result.ok) throw new Error(result.error);
      await load();
    }catch(e){setError(e.message);}
  };

  const reinstallOllama = async () => {
    const button=$("ollama-reinstall-button");
    if(button){button.disabled=true;button.textContent=tr("Starting installation…","Démarrage de l'installation…");}
    setError("");
    try{
      const result=await api("/api/ollama/install",{method:"POST",body:JSON.stringify({})});
      if(!result.ok) throw new Error(result.error);
      await load();
    }catch(e){setError(e.message);}
    finally{
      if(button){button.disabled=false;button.textContent=tr("Reinstall Ollama","Réinstaller Ollama");}
    }
  };

  const startOllama = async () => {
    const button=$("ollama-start-button");
    if(button){button.disabled=true;button.textContent=tr("Starting Ollama…","Démarrage d'Ollama…");}
    setError("");
    try{
      const result=await api("/api/ollama/start",{method:"POST",body:JSON.stringify({})});
      if(!result.ok) throw new Error(result.error||tr("Could not start Ollama.","Impossible de démarrer Ollama."));
      await load();
    }catch(e){setError(e.message);}
    finally{
      if(button){button.disabled=false;button.textContent=tr("Start / repair Ollama","Démarrer / réparer Ollama");}
    }
  };

  const uninstallOllama = async () => {
    const message=tr(
      "Uninstall Ollama from this server? This permanently deletes downloaded models and Ollama data. Checo specialists and libraries will remain.",
      "Désinstaller Ollama de ce serveur ? Cela supprimera définitivement les modèles téléchargés et les données Ollama. Les spécialistes et bibliothèques Checo seront conservés."
    );
    if(!window.confirm(message)) return;
    const button=$("ollama-uninstall-button");
    if(button){button.disabled=true;button.textContent=tr("Uninstalling…","Désinstallation…");}
    setError("");
    try{
      const result=await api("/api/ollama/uninstall",{
        method:"POST",body:JSON.stringify({confirm:true})
      });
      if(!result.ok) throw new Error(result.error);
      selected=null;
      autoSelectAfterPull=null;
      await load();
      setError(tr(
        "Ollama, its downloaded models and its data were removed. You can reinstall it from the Dashboard.",
        "Ollama, ses modèles téléchargés et ses données ont été supprimés. Tu peux le réinstaller depuis le tableau de bord."
      ));
    }catch(e){setError(e.message);}
    finally{
      if(button){button.disabled=false;button.textContent=tr("Uninstall Ollama","Désinstaller Ollama");}
    }
  };

  const renderPull = () => {
    const pull=currentStatus?.pull||{};
    const card=$("pull-progress-card");
    if(!card) return;
    // Success is represented by the model becoming "Downloaded" in its card.
    // Keep the progress panel only while an actual transfer is running.
    if(!pull.running){
      card.hidden=true;
      return;
    }
    card.hidden=false;
    $("pull-progress-title").textContent=`${tr("Downloading","Téléchargement")} ${pull.model||""}`;
    const total=Number(pull.total||0), done=Number(pull.completed||0);
    const pct=total>0?Math.min(100,done/total*100):0;
    $("pull-progress-percent").textContent=`${pct.toFixed(0)}%`;
    $("pull-progress-bar").style.width=`${pct}%`;
    $("pull-progress-status").textContent=pull.statusText || pull.status || "";
  };

  const updateAccess = () => {
    const ready=!!selected;
    const previous=!!window.checoBaseModelReady;
    window.checoBaseModelReady=ready;
    if(previous!==ready) window.dispatchEvent(new CustomEvent("checo:base-model-ready"));
    const notice=$("base-ai-lock-notice");
    if(notice){
      notice.hidden=ready;
      notice.textContent=tr(
        "Select and download a base model to unlock Specialist AI.",
        "Téléchargez et sélectionnez un modèle de base pour débloquer Specialist AI."
      );
    }
    const specialistNote=$("specialist-gate-note");
    if(specialistNote) specialistNote.hidden=ready;

    const required=$("base-ai-required");
    if(required) required.hidden=ready;

    const selectedRow=$("selected-model-row");
    if(selectedRow){
      selectedRow.replaceChildren();
      if(ready){
        const dot=document.createElement("i"); dot.className="selected-indicator";
        const label=document.createElement("span");
        label.append(document.createTextNode(`${tr("Selected base model","Modèle de base sélectionné")} : `));
        const strong=document.createElement("strong"); strong.textContent=selected; label.append(strong);
        label.append(document.createTextNode(` · ${tr("Specialist AI unlocked","Specialist AI déverrouillé")}`));
        selectedRow.append(dot,label);
        const change=document.createElement("button");
        change.type="button"; change.className="quiet-button";
        change.textContent=tr("Deselect model","Désélectionner");
        change.addEventListener("click",()=>selectModel(null));
        selectedRow.append(change);
      } else {
        const label=document.createElement("span");
        label.textContent=tr("No base model selected","Aucun modèle de base sélectionné");
        selectedRow.append(label);
      }
    }
  };

  const renderStatus = () => {
    if(!currentStatus) return;
    const installed=!!currentStatus.installed;
    const running=!!currentStatus.running;
    const installState=currentStatus.installation?.status;
    const line=$("ollama-status-line");
    const lineText=$("ollama-status-text");
    if(line && lineText){
      line.className="ollama-status-line "+(installed?"ready":installState==="installing"?"installing":"missing");
      lineText.textContent=installed
        ? tr("Ollama installed","Ollama installé")
        : installState==="installing"
          ? tr("Ollama installation in progress","Installation d’Ollama en cours")
          : tr("Ollama not installed","Ollama non installé");
    }

    if(installed) setBadge("ready",tr("Installed","Installé"));
    else if(installState==="installing") setBadge("pending",tr("Installing","Installation en cours"));
    else setBadge("error",tr("Not installed","Non installé"));

    const config=$("base-ai-config");
    config.hidden=!installed || !running;
    const uninstallButton=$("ollama-uninstall-button");
    if(uninstallButton) uninstallButton.hidden=!installed;
    const reinstallButton=$("ollama-reinstall-button");
    if(reinstallButton) reinstallButton.hidden=installed || !currentStatus.disabled_by_user;
    const startButton=$("ollama-start-button");
    if(startButton) startButton.hidden=!installed || running;
    if(installed && !running){
      setError(tr(
        "Ollama is installed but its local API is not reachable yet.",
        "Ollama est installé, mais son API locale n'est pas encore accessible."
      ));
    } else if(installState==="failed"){
      setError(currentStatus.installation?.error || tr("Ollama installation failed.","L'installation d'Ollama a échoué."));
    } else {
      setError("");
    }

    if(running){
      renderHardware();
      renderModels();
      renderPull();
      updateAccess();
    } else {
      selected=null;
      window.checoBaseModelReady=false;
      updateAccess();
    }
  };

  const load = async () => {
    try {
      const [status,catalog] = await Promise.all([
        api("/api/ollama/status"), api("/api/ollama/catalog")
      ]);
      currentStatus=status;
      catalogue=catalog.models||[];
      recommendation=catalog;
      selected=status.selected_model||null;

      const pull=status.pull||{};
      if(previousPullStatus==="running" && !pull.running && pull.status==="success"){
        if(autoSelectAfterPull && !selected && pull.model===autoSelectAfterPull){
          await selectModel(autoSelectAfterPull);
          autoSelectAfterPull=null;
          previousPullStatus=pull.status;
          return;
        }
        autoSelectAfterPull=null;
      }
      previousPullStatus=pull.running?"running":pull.status||"idle";
      renderStatus();
    } catch(e) {
      setBadge("error",tr("Connection error","Erreur de connexion"));
      setError(e.message);
    }
  };

  const pullModel = async (model) => {
    setError("");
    try{
      const result=await api("/api/ollama/pull",{
        method:"POST",body:JSON.stringify({model})
      });
      if(!result.ok) throw new Error(result.error);
      autoSelectAfterPull=model;
      previousPullStatus="running";
      await load();
    } catch(e){setError(e.message);}
  };

  $("ollama-uninstall-button")?.addEventListener("click",uninstallOllama);
  $("ollama-reinstall-button")?.addEventListener("click",reinstallOllama);
  $("ollama-start-button")?.addEventListener("click",startOllama);

  $("language")?.addEventListener("change",e=>{
    language=e.target.value;
    renderStatus();
  });

  load();
  setInterval(load,3000);
})();
