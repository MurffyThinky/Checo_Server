(() => {
  const $ = id => document.getElementById(id);
  const api = async (url, options={}) => {
    const response = await fetch(url, {headers:{"Content-Type":"application/json"}, ...options});
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || data.error || `HTTP ${response.status}`);
    return data;
  };
  const words = {
    en:{
      specialist_title:"Specialist AI",specialist_subtitle:"Create and manage domain-focused AI assistants",specialist_locked:"Select and download a base model to unlock Specialist AI.",
      create_specialist:"Create a specialist",create_intro:"Define its identity, purpose and working rules. It will use your selected base model.",
      field_name:"Specialist name",field_purpose:"What should this specialist help you with?",field_role:"Role and expertise",field_instructions:"Working instructions",field_audience:"Target audience",field_tone:"Tone and communication style",field_constraints:"Rules and limitations",field_output:"Expected answer format",
      create_note:"The specialist profile is saved on this Checo server.",create_button:"Create specialist",cancel:"Cancel",your_specialists:"Your specialists",new:"+ New",
      specialist_local_note:"Profiles and library data are stored locally on this server.",tab_chat:"Chat",tab_library:"Library",tab_learn:"Learn",tab_mcp:"MCP actions",tab_settings:"Profile",
      chat_context_note:"Answers use the specialist profile and its library as the primary knowledge source.",chat_empty:"Start a conversation with your specialist.",
      send:"Send",library_title:"Knowledge library",library_intro:"Reference material that the specialist consults when answering.",resource_title:"Resource title",resource_category:"Category",
      resource_content:"Content / notes",library_limit_note:"Text entries for this first prototype. File import and indexing will come later.",add_resource:"Add to library",
      learn_title:"Learning pipeline",learn_description:"This area will later handle document ingestion, extraction, chunking, embeddings, indexing and evaluation. For now, add reference text in the Library.",
      step_import:"Import resources",step_process:"Process and index",step_evaluate:"Evaluate knowledge",coming_soon:"Planned for a future version",
      mcp_title:"Tools and MCP actions",mcp_description:"This space is reserved for connecting MCP servers, discovering tools, granting permissions and reviewing actions before execution. No external action can be run yet.",
      not_connected:"No MCP server connected",profile_title:"Specialist profile",base_model:"Base model",created:"Created",no_specialists:"No specialists yet.",resource_empty:"No resources in this library yet.",
      added:"Added to library",delete:"Delete",confirm_delete:"Delete this library entry?",sending:"Thinking…",resource_count:"resources",resource:"resource",
      create_error:"Could not create specialist.",library_error:"Could not add resource.",chat_error:"The message could not be sent.",no_base:"Select and download a base model and make sure Ollama is running.",
      search:"Search library…",user:"You",assistant:"Specialist",model_changed:"The selected base model changed. This specialist was created with another model.",
      chat_placeholder:"Write a message…",resource_hint:"Entries are included in the specialist context. The first prototype uses simple context injection, not vector search or fine-tuning."
    },
    fr:{
      specialist_title:"Specialist AI",specialist_subtitle:"Créer et gérer des assistants IA spécialisés par domaine",specialist_locked:"Sélectionne et télécharge un modèle de base pour débloquer Specialist AI.",
      create_specialist:"Créer un spécialiste",create_intro:"Définis son identité, son objectif et ses règles de travail. Il utilisera le modèle de base sélectionné.",
      field_name:"Nom du spécialiste",field_purpose:"Dans quel domaine ce spécialiste doit-il t'aider ?",field_role:"Rôle et expertise",field_instructions:"Consignes de fonctionnement",field_audience:"Public cible",field_tone:"Ton et style de communication",field_constraints:"Règles et limites",field_output:"Format de réponse attendu",
      create_note:"Le profil est enregistré sur ce serveur Checo.",create_button:"Créer le spécialiste",cancel:"Annuler",your_specialists:"Tes spécialistes",new:"+ Nouveau",
      specialist_local_note:"Les profils et les données de bibliothèque sont stockés localement sur ce serveur.",tab_chat:"Discussion",tab_library:"Bibliothèque",tab_learn:"Apprendre",tab_mcp:"Actions MCP",tab_settings:"Profil",
      chat_context_note:"Les réponses utilisent le profil et la bibliothèque du spécialiste comme source de connaissances principale.",chat_empty:"Commence une discussion avec ton spécialiste.",
      send:"Envoyer",library_title:"Bibliothèque de connaissances",library_intro:"Ressources de référence consultées par le spécialiste pour répondre.",resource_title:"Titre de la ressource",resource_category:"Catégorie",
      resource_content:"Contenu / notes",library_limit_note:"Cette première version accepte du texte. L'import de fichiers et l'indexation arriveront plus tard.",add_resource:"Ajouter à la bibliothèque",
      learn_title:"Pipeline d'apprentissage",learn_description:"Cet espace accueillera ensuite l'import, l'extraction, le découpage, les embeddings, l'indexation et l'évaluation des documents. Pour l'instant, ajoute du texte dans la Bibliothèque.",
      step_import:"Importer les ressources",step_process:"Traiter et indexer",step_evaluate:"Évaluer les connaissances",coming_soon:"Prévu dans une prochaine version",
      mcp_title:"Outils et actions MCP",mcp_description:"Cet espace servira à connecter des serveurs MCP, découvrir leurs outils, gérer les autorisations et vérifier les actions avant exécution. Aucune action externe ne peut encore être lancée.",
      not_connected:"Aucun serveur MCP connecté",profile_title:"Profil du spécialiste",base_model:"Modèle de base",created:"Créé le",no_specialists:"Aucun spécialiste pour le moment.",resource_empty:"Aucune ressource dans cette bibliothèque.",
      added:"Ajouté à la bibliothèque",delete:"Supprimer",confirm_delete:"Supprimer cette ressource ?",sending:"Réflexion en cours…",resource_count:"ressources",resource:"ressource",
      create_error:"Impossible de créer le spécialiste.",library_error:"Impossible d'ajouter la ressource.",chat_error:"Le message n'a pas pu être envoyé.",no_base:"Sélectionne un modèle de base et vérifie qu'Ollama fonctionne.",
      search:"Rechercher dans la bibliothèque…",user:"Toi",assistant:"Spécialiste",model_changed:"Le modèle de base sélectionné a changé. Ce spécialiste a été créé avec un autre modèle.",
      chat_placeholder:"Écris un message…",resource_hint:"Les entrées sont intégrées au contexte du spécialiste. Cette première version utilise une injection simple de contexte, pas de recherche vectorielle ni de fine-tuning."
    }
  };
  let lang = localStorage.getItem("checo-language") || "en";
  const t = key => (words[lang] && words[lang][key]) || key;
  let specialists=[], activeId=null, activeData=null, busy=false;
  const setError=(id,message)=>{const el=$(id);if(!el)return;el.textContent=message||"";el.hidden=!message};
  const text=(tag,cls,value)=>{const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=value||"";return el;};

  function applyText(){
    document.querySelectorAll("#specialist-page [data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n);});
    const input=$("chat-input");if(input)input.placeholder=t("chat_placeholder");
    const search=$("library-search");if(search)search.placeholder=t("search");
    const placeholders = lang==="fr"
      ? {"name":"ex. Assistant Unreal Engine","purpose":"Décris son domaine, ses objectifs et les problèmes à résoudre.","role":"ex. Assistant technique senior, formateur, analyste…","audience":"À qui s'adresse ce spécialiste ?","tone":"ex. Clair, patient, technique…","constraints":"Que doit-il éviter ou toujours vérifier ?","output_format":"ex. Étapes détaillées, résumé concis…","instructions":"Méthodologie, processus et consignes particulières…","title":"Document, note, procédure…","category":"Général","content":"Colle ici du texte, des notes ou une ressource de référence…"}
      : {"name":"e.g. Unreal Engine Assistant","purpose":"Describe its domain, goals and the problems it should solve.","role":"e.g. Senior technical assistant, tutor, analyst…","audience":"Who will use this specialist?","tone":"e.g. Clear, patient, technical…","constraints":"What should it avoid or always verify?","output_format":"e.g. Step-by-step, concise summary…","instructions":"Methodology, workflow and special instructions…","title":"Document, note, procedure…","category":"General","content":"Paste text, notes or reference content…"};
    Object.entries(placeholders).forEach(([name,value])=>{const el=document.querySelector(`#specialist-page [name="${name}"]`);if(el)el.placeholder=value;});
    renderList();
    if(activeData){renderLibrary();renderChat();renderProfile();}
  }
  function showWorkspaceTab(name){
    document.querySelectorAll(".workspace-tab").forEach(b=>b.classList.toggle("active",b.dataset.workspaceTab===name));
    document.querySelectorAll(".workspace-panel").forEach(p=>p.classList.toggle("active",p.id===`workspace-${name}`));
  }
  function renderList(){
    const host=$("specialist-list");if(!host)return;host.replaceChildren();
    if(!specialists.length){host.append(text("div","specialist-list-empty",t("no_specialists")));return;}
    specialists.forEach(item=>{
      const b=text("button","specialist-list-item"+(item.id===activeId?" active":""),item.name);
      b.type="button";b.addEventListener("click",()=>selectSpecialist(item.id));host.append(b);
    });
  }
  function showCreateMode(show){
    $("specialist-create-panel").hidden=!show;
    $("specialist-layout").hidden=show || !specialists.length;
    const cancel=$("cancel-specialist-button");if(cancel)cancel.hidden=!specialists.length;
    if(show){$("specialist-create-form").reset();setError("specialist-create-error","");}
  }
  async function loadSpecialists(){
    try{
      const data=await api("/api/specialists");
      if(!data.allowed){$("specialist-gate-note").hidden=false;$("specialist-gate-note").textContent=t("no_base");return;}
      $("specialist-gate-note").hidden=true;
      $("specialist-base-chip").textContent=`${t("base_model")} · ${data.base_model}`;
      specialists=data.specialists||[];
      if(activeId && !specialists.some(x=>x.id===activeId))activeId=null;
      renderList();
      if(specialists.length){
        showCreateMode(false);
        if(!activeId)activeId=specialists[0].id;
        await selectSpecialist(activeId);
      }else showCreateMode(true);
    }catch(e){$("specialist-gate-note").hidden=false;$("specialist-gate-note").textContent=e.message;}
  }
  async function selectSpecialist(id){
    activeId=id;
    try{
      activeData=await api(`/api/specialists/${encodeURIComponent(id)}`);
      renderList();showCreateMode(false);
      const s=activeData.specialist;
      $("active-specialist-name").textContent=s.name;
      $("active-specialist-purpose").textContent=s.purpose;
      $("active-specialist-model").textContent=s.base_model;
      renderLibrary();renderChat();renderProfile();
    }catch(e){setError("chat-error",e.message);}
  }
  function renderLibrary(){
    const host=$("library-list");if(!host||!activeData)return;host.replaceChildren();
    const entries=activeData.library||[];
    $("library-count").textContent=`${entries.length} ${t("resource_count")}`;
    const query=($("library-search")?.value||"").toLowerCase();
    const filtered=entries.filter(x=>`${x.title} ${x.category} ${x.content}`.toLowerCase().includes(query));
    if(!filtered.length){host.append(text("div","library-empty",entries.length?t("resource_empty"):t("resource_empty")));return;}
    filtered.forEach(entry=>{
      const card=text("article","library-entry");
      const head=text("div","library-entry-head");
      const meta=text("span","library-category",entry.category||"General");
      const title=text("h4","",entry.title);
      const del=text("button","library-delete",t("delete"));del.type="button";
      del.addEventListener("click",async()=>{
        if(!window.confirm(t("confirm_delete")))return;
        try{await api(`/api/specialists/${activeId}/library/${entry.id}`,{method:"DELETE"});await selectSpecialist(activeId);}
        catch(e){setError("chat-error",e.message);}
      });
      head.append(meta,del);card.append(head,title);
      const body=text("p","library-entry-content",entry.content);card.append(body);
      host.append(card);
    });
  }
  function renderChat(){
    const host=$("chat-messages");if(!host||!activeData)return;host.replaceChildren();
    const messages=activeData.messages||[];
    if(!messages.length){host.append(text("div","chat-empty",t("chat_empty")));return;}
    messages.forEach(m=>{
      const bubble=text("article",`chat-message ${m.role==="user"?"from-user":"from-assistant"}`);
      bubble.append(text("div","chat-message-role",m.role==="user"?t("user"):t("assistant")));
      bubble.append(text("div","chat-message-content",m.content));host.append(bubble);
    });
    host.scrollTop=host.scrollHeight;
  }
  function renderProfile(){
    const host=$("profile-details");if(!host||!activeData)return;host.replaceChildren();
    const s=activeData.specialist;
    [["field_name",s.name],["field_purpose",s.purpose],["field_role",s.role||"—"],["field_audience",s.audience||"—"],["field_tone",s.tone||"—"],["field_constraints",s.constraints||"—"],["field_output",s.output_format||"—"],["field_instructions",s.instructions||"—"],["base_model",s.base_model],["created",new Date(s.created_at*1000).toLocaleString(lang==="fr"?"fr-FR":"en-US")]].forEach(([label,value])=>{
      const row=text("div","profile-detail");row.append(text("span","",t(label)),text("strong","",value));host.append(row);
    });
    host.append(text("p","profile-footnote",t("resource_hint")));
  }
  document.querySelectorAll(".workspace-tab").forEach(b=>b.addEventListener("click",()=>showWorkspaceTab(b.dataset.workspaceTab)));
  $("new-specialist-button")?.addEventListener("click",()=>showCreateMode(true));
  $("cancel-specialist-button")?.addEventListener("click",()=>{showCreateMode(false);if(activeId)selectSpecialist(activeId);});
  $("specialist-create-form")?.addEventListener("submit",async e=>{
    e.preventDefault();setError("specialist-create-error","");
    const form=new FormData(e.currentTarget);const button=$("create-specialist-button");button.disabled=true;
    try{
      const result=await api("/api/specialists",{method:"POST",body:JSON.stringify(Object.fromEntries(form.entries()))});
      if(!result.ok)throw new Error(result.error||t("create_error"));
      specialists.push(result.specialist);activeId=result.specialist.id;
      await selectSpecialist(activeId);showWorkspaceTab("chat");
    }catch(err){setError("specialist-create-error",err.message||t("create_error"));}
    finally{button.disabled=false;}
  });
  $("library-form")?.addEventListener("submit",async e=>{
    e.preventDefault();if(!activeId)return;
    const form=new FormData(e.currentTarget);const button=e.currentTarget.querySelector('button[type="submit"]');button.disabled=true;
    try{
      const result=await api(`/api/specialists/${activeId}/library`,{method:"POST",body:JSON.stringify(Object.fromEntries(form.entries()))});
      if(!result.ok)throw new Error(result.error||t("library_error"));
      e.currentTarget.reset();await selectSpecialist(activeId);
    }catch(err){setError("chat-error",err.message||t("library_error"));}
    finally{button.disabled=false;}
  });
  $("library-search")?.addEventListener("input",renderLibrary);
  $("specialist-chat-form")?.addEventListener("submit",async e=>{
    e.preventDefault();if(!activeId||busy)return;
    const input=$("chat-input"),message=input.value.trim();if(!message)return;
    busy=true;setError("chat-error","");const button=$("chat-send");button.disabled=true;button.textContent=t("sending");
    try{
      const result=await api(`/api/specialists/${activeId}/chat`,{method:"POST",body:JSON.stringify({message})});
      if(!result.ok)throw new Error(result.error||t("chat_error"));
      input.value="";await selectSpecialist(activeId);
    }catch(err){setError("chat-error",err.message||t("chat_error"));}
    finally{busy=false;button.disabled=false;button.textContent=t("send");}
  });
  $("language")?.addEventListener("change",e=>{lang=e.target.value;applyText();});
  applyText();
  loadSpecialists();
  window.addEventListener("checo:base-model-ready",loadSpecialists);
})();
