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
  let pollTimer = null;
  let selected = null;
  let language = localStorage.getItem("checo-language") || "en";
  const tr = (en, fr) => language === "fr" ? fr : en;
  const setError = (message) => { const el=$("base-ai-error"); el.hidden=!message; el.textContent=message||""; };
  const setBadge = (state, text) => {
    const badge=$("ollama-badge"); badge.className=`engine-badge ${state}`;
    $("ollama-state-label").textContent=text;
  };
  const fmtBytes = (n) => {
    if (n == null) return "—";
    const units=["B","KB","MB","GB"]; let i=0;
    while(n>=1024 && i<units.length-1){n/=1024;i++;}
    return `${n.toFixed(i?1:0)} ${units[i]}`;
  };
  const installedNames = () => new Set((currentStatus?.models||[]).map(m=>m.name));
  const renderHardware = () => {
    const host=$("hardware-summary"); if(!host || !recommendation) return;
    const items=[
      [tr("Detected RAM","RAM détectée"),`${recommendation.total_ram_gb} GB`],
      [tr("Available RAM","RAM disponible"),`${recommendation.available_ram_gb} GB`],
      [tr("GPU VRAM","VRAM GPU"),recommendation.gpu_vram_gb ? `${recommendation.gpu_vram_gb} GB` : tr("Not detected","Non détectée")],
      [tr("Logical CPU cores","Cœurs CPU logiques"),recommendation.logical_cores]
    ];
    host.innerHTML=items.map(([label,value])=>`<span class="hardware-chip">${label}<strong>${value}</strong></span>`).join("");
    const rec=catalogue.find(m=>m.name===recommendation.recommended_model);
    $("recommendation-model").textContent=recommendation.recommended_model||"—";
    $("recommendation-text").textContent=rec ? rec.description : "";
  };
  const renderModels = () => {
    const host=$("model-grid"); if(!host) return;
    const installed=installedNames();
    host.replaceChildren();
    catalogue.forEach(model=>{
      const isInstalled=installed.has(model.name);
      const isSelected=selected===model.name;
      const isRecommended=recommendation?.recommended_model===model.name;
      const card=document.createElement("article");
      card.className="model-card"+(isRecommended?" recommended":"")+(isSelected?" selected":"");
      const top=document.createElement("div");top.className="model-card-top";
      const name=document.createElement("span");name.className="model-name";name.textContent=model.name;top.append(name);
      if(isRecommended){const tag=document.createElement("span");tag.className="model-reco-tag";tag.textContent=tr("Recommended","Conseillé");top.append(tag)}
      card.append(top);
      const param=document.createElement("div");param.className="model-param";param.textContent=`${model.parameters} parameters`;card.append(param);
      const size=document.createElement("div");size.className="model-size";size.textContent=`${tr("Download","Téléchargement")} · ${model.size}`;card.append(size);
      const desc=document.createElement("div");desc.className="model-desc";desc.textContent=(language==="fr" ? model.description_fr : model.description) || model.description;card.append(desc);
      const ram=document.createElement("div");ram.className="model-param";ram.textContent=`${tr("Suggested RAM","RAM indicative")} · ${model.min_ram_gb} GB+ · ${tr("CPU threads","threads CPU")} ${model.min_logical_cores}+`;card.append(ram);
      if(isInstalled){const tag=document.createElement("span");tag.className="model-installed-tag";tag.textContent=tr("Downloaded","Téléchargé");card.append(tag)}
      const button=document.createElement("button");button.type="button";button.className="model-action"+(isSelected?" primary":"");
      if(isSelected){button.textContent=tr("Selected","Sélectionné");button.disabled=true}
      else if(isInstalled){button.textContent=tr("Select this model","Sélectionner");button.addEventListener("click",()=>selectModel(model.name))}
      else {button.textContent=tr("Download model","Télécharger");button.disabled=!!currentStatus?.pull?.running;button.addEventListener("click",()=>pullModel(model.name))}
      card.append(button);host.append(card);
    });
  };
  const renderPull = () => {
    const pull=currentStatus?.pull||{};
    const card=$("pull-progress-card");
    if(!pull.running && pull.status!=="success" && pull.status!=="failed"){card.hidden=true;return}
    card.hidden=false;
    $("pull-progress-title").textContent=pull.running?`${tr("Downloading","Téléchargement")} ${pull.model||""}`:
      pull.status==="success"?tr("Download complete","Téléchargement terminé"):tr("Download failed","Échec du téléchargement");
    const total=Number(pull.total||0), done=Number(pull.completed||0);
    const pct=total>0?Math.min(100,done/total*100):pull.status==="success"?100:0;
    $("pull-progress-percent").textContent=`${pct.toFixed(0)}%`;
    $("pull-progress-bar").style.width=`${pct}%`;
    $("pull-progress-status").textContent=pull.error || pull.statusText || pull.status || "";
  };
  const updateAccess = () => {
    const ready=!!selected;
    window.checoBaseModelReady=ready;
    const notice=$("base-ai-lock-notice");
    if(notice){notice.hidden=ready;notice.textContent=tr("Select and download a base model to unlock Specialist AI.","Téléchargez et sélectionnez un modèle de base pour débloquer Specialist AI.")}
    const specialistNote=$("specialist-gate-note");
    if(specialistNote){specialistNote.hidden=ready}
    const selectedRow=$("selected-model-row");
    selectedRow.innerHTML=ready?`<i class="selected-indicator"></i><span>${tr("Selected base model","Modèle de base sélectionné")} : <strong>${selected}</strong> · ${tr("Specialist AI unlocked","Specialist AI déverrouillé")}</span>`:
      `<span>${tr("No base model selected","Aucun modèle de base sélectionné")}</span>`;
  };
  const renderStatus = () => {
    if(!currentStatus)return;
    const installed=currentStatus.installed;
    const running=currentStatus.running;
    const box=$("ollama-install-box");
    const button=$("ollama-install-button");
    const progress=$("ollama-install-progress");
    const config=$("base-ai-config");
    if(!installed){
      setBadge("pending",tr("Not installed","Non installé"));
      box.hidden=false; config.hidden=true; progress.hidden=!!(currentStatus.installation?.status!=="installing");
      button.hidden=false; button.disabled=currentStatus.installation?.status==="installing";
      button.textContent=tr("Install Ollama automatically","Installer Ollama automatiquement");
      button.onclick=installOllama;
      if(currentStatus.installation?.status==="installing"){progress.hidden=false;button.disabled=true}
    } else if(!running){
      setBadge("error",tr("Service unavailable","Service indisponible"));
      box.hidden=false;config.hidden=true;progress.hidden=true;
      button.hidden=false;button.disabled=false;button.textContent=tr("Start Ollama","Démarrer Ollama");button.onclick=startOllama;
    } else {
      setBadge("ready",tr("Ollama is ready","Ollama opérationnel"));
      box.hidden=true;progress.hidden=true;config.hidden=false;
    }
    $("ollama-install-progress-text").textContent=currentStatus.installation?.error ||
      tr("Checo is installing Ollama in the background. This may take a few minutes.","Checo installe Ollama en arrière-plan. Cela peut prendre quelques minutes.");
    if(running){renderHardware();renderModels();renderPull();updateAccess()}
    else {selected=null;window.checoBaseModelReady=false;updateAccess()}
    setError(currentStatus.installation?.status==="failed" ? currentStatus.installation.error : "");
  };
  const load = async () => {
    try {
      const [status,catalog] = await Promise.all([api("/api/ollama/status"),api("/api/ollama/catalog")]);
      currentStatus=status;catalogue=catalog.models||[];recommendation=catalog;
      selected=status.selected_model||null;renderStatus();
    } catch(e) { setBadge("error",tr("Connection error","Erreur de connexion"));setError(e.message); }
  };
  const installOllama = async () => {
    setError("");$("ollama-install-button").disabled=true;
    try {const result=await api("/api/ollama/install",{method:"POST"});if(!result.ok)throw new Error(result.error);$("ollama-install-progress").hidden=false;setBadge("pending",tr("Installing Ollama…","Installation d'Ollama…"));await load();}
    catch(e){setError(e.message);$("ollama-install-button").disabled=false;}
  };
  const startOllama = async () => {
    setError("");$("ollama-install-button").disabled=true;
    try{const result=await api("/api/ollama/start",{method:"POST"});if(!result.ok)throw new Error(result.error);await load();}
    catch(e){setError(e.message);$("ollama-install-button").disabled=false;}
  };
  const pullModel = async (model) => {
    setError("");
    try{const result=await api("/api/ollama/pull",{method:"POST",body:JSON.stringify({model})});if(!result.ok)throw new Error(result.error);await load();}
    catch(e){setError(e.message);}
  };
  const selectModel = async (model) => {
    setError("");
    try{const result=await api("/api/ollama/select",{method:"POST",body:JSON.stringify({model})});if(!result.ok)throw new Error(result.error);await load();}
    catch(e){setError(e.message);}
  };
  $("refresh-ollama")?.addEventListener("click",load);
  $("language")?.addEventListener("change",e=>{language=e.target.value;load();});
  load();
  pollTimer=setInterval(load,4000);
})();