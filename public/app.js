(() => {
  const KEY = "baraka.v2.data";
  const $ = (id) => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {notes:[],tasks:[],projects:[]}; } catch { return {notes:[],tasks:[],projects:[]}; } };
  let data = load();
  const save = () => { localStorage.setItem(KEY, JSON.stringify(data)); render(); };
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const stamp = () => new Date().toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"});
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random()));
  const show = (view) => {
    document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
    document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));
    $(view+"View").classList.remove("hidden");
  };
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view)));
  document.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.jump)));

  function addCapture(text, type) {
    const clean=text.trim(); if(!clean) return;
    const entry={id:id(),text:clean,created:stamp()};
    if(type==="task") data.tasks.unshift({...entry,done:false});
    else data.notes.unshift(entry);
    $("quickInput").value=""; save();
  }
  $("captureBtn").addEventListener("click",()=>addCapture($("quickInput").value,$("captureType").value));
  $("quickInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();addCapture($("quickInput").value,$("captureType").value);}});

  $("projectBtn").addEventListener("click",()=>{
    const name=$("projectInput").value.trim(); if(!name)return;
    data.projects.unshift({id:id(),name,created:stamp(),status:"En cours"});
    $("projectInput").value="";save();
  });
  $("projectInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("projectBtn").click();});

  function itemHTML(item, kind) {
    if(kind==="task") return `<article class="item"><input class="check" type="checkbox" data-done="${item.id}" ${item.done?"checked":""} aria-label="Tâche terminée"><div class="item-main"><strong>${esc(item.text)}</strong><small>${esc(item.created)}</small></div><button class="icon-btn" data-delete="${kind}:${item.id}" aria-label="Supprimer">✕</button></article>`;
    const title=kind==="project"?item.name:item.text;
    return `<article class="item"><div class="item-main"><strong>${esc(title)}</strong><small>${kind==="project"?"Projet · ":""}${esc(item.created)}</small></div><button class="icon-btn" data-delete="${kind}:${item.id}" aria-label="Supprimer">✕</button></article>`;
  }
  function bindActions(){
    document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>{
      const [kind,itemId]=b.dataset.delete.split(":"); data[kind]=data[kind].filter(x=>x.id!==itemId);save();
    }));
    document.querySelectorAll("[data-done]").forEach(c=>c.addEventListener("change",()=>{
      const t=data.tasks.find(x=>x.id===c.dataset.done);if(t){t.done=c.checked;save();}
    }));
  }
  function render(){
    $("noteCount").textContent=data.notes.length;
    $("taskCount").textContent=data.tasks.filter(t=>!t.done).length;
    $("projectCount").textContent=data.projects.length;
    $("notesList").innerHTML=data.notes.map(n=>itemHTML(n,"note")).join("");
    $("tasksList").innerHTML=data.tasks.map(t=>itemHTML(t,"task")).join("");
    $("projectsList").innerHTML=data.projects.map(p=>itemHTML(p,"project")).join("");
    $("notesEmpty").classList.toggle("hidden",data.notes.length>0);
    $("tasksEmpty").classList.toggle("hidden",data.tasks.length>0);
    $("projectsEmpty").classList.toggle("hidden",data.projects.length>0);
    const recent=[...data.notes.map(x=>({...x,kind:"Note"})),...data.tasks.map(x=>({...x,kind:"Tâche"})),...data.projects.map(x=>({...x,text:x.name,kind:"Projet"}))].slice(0,4);
    $("recentList").innerHTML=recent.length?recent.map(x=>`<article class="item"><div class="item-main"><strong>${esc(x.text)}</strong><small>${esc(x.kind)} · ${esc(x.created)}</small></div></article>`).join(""):`<p class="empty">Tes ajouts récents apparaîtront ici.</p>`;
    bindActions();
  }
  $("todayLabel").textContent=new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
  render();

  const voiceBtn=$("voiceBtn"), voiceStatus=$("voiceStatus");
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){voiceBtn.disabled=true;voiceBtn.style.opacity=".45";voiceStatus.textContent="La dictée vocale n'est pas disponible dans ce navigateur. Tu peux toujours écrire ici.";}
  else {
    const rec=new SpeechRecognition();rec.lang="fr-FR";rec.interimResults=false;rec.maxAlternatives=1;
    voiceBtn.addEventListener("click",()=>{
      try{rec.start();voiceBtn.classList.add("listening");voiceStatus.textContent="J'écoute…";}catch{voiceStatus.textContent="La dictée est déjà en cours.";}
    });
    rec.onresult=e=>{const words=e.results[0][0].transcript;$("quickInput").value=words;$("quickInput").focus();voiceStatus.textContent="Texte reconnu. Vérifie-le puis ajoute-le comme note ou tâche.";};
    rec.onerror=()=>voiceStatus.textContent="La dictée n'a pas fonctionné. Vérifie l'autorisation du micro ou écris ton idée.";
    rec.onend=()=>voiceBtn.classList.remove("listening");
  }

  // BARAKA IA — les messages sont envoyés uniquement après action explicite.
  // La conversation reste en mémoire vive et n'est pas enregistrée dans localStorage.
  const chatForm = $("chatForm");
  const chatInput = $("chatInput");
  const chatLog = $("chatLog");
  const chatStatus = $("chatStatus");
  const chatSend = $("chatSend");
  let chatHistory = [];
  const chatWorkspace = $("chatWorkspace");
  const chatActions = $("chatActions");

  function showProposedActions(actions) {
    if (!chatActions || !Array.isArray(actions)) return;
    actions.forEach(action => {
      if (!action || !["task", "note", "project"].includes(action.type)) return;
      const value = String(action.type === "project" ? action.name || "" : action.text || "").trim();
      if (!value) return;
      const card = document.createElement("div");
      card.className = "action-proposal";
      const label = document.createElement("span");
      label.textContent = "Proposition · " + (action.type === "task" ? "Tâche" : action.type === "note" ? "Note" : "Projet") + " : " + value;
      const accept = document.createElement("button");
      accept.type = "button";
      accept.className = "secondary";
      accept.textContent = "Ajouter";
      accept.addEventListener("click", () => {
        if (action.type === "task") data.tasks.unshift({id:id(),text:value.slice(0,500),created:stamp(),done:false});
        else if (action.type === "note") data.notes.unshift({id:id(),text:value.slice(0,5000),created:stamp()});
        else data.projects.unshift({id:id(),name:value.slice(0,80),created:stamp(),status:"En cours"});
        save();
        accept.disabled = true;
        accept.textContent = "Ajouté";
      });
      card.append(label, accept);
      chatActions.appendChild(card);
    });
  }

  function addChatBubble(text, role) {
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${role}`;
    bubble.textContent = text;
    chatLog.appendChild(bubble);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  if (chatForm) {
    chatForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const message = chatInput.value.trim();
      if (!message || chatSend.disabled) return;
      const workspaceForThisMessage = chatWorkspace && chatWorkspace.checked ? data : undefined;
      if (chatWorkspace) chatWorkspace.checked = false;

      addChatBubble(message, "user");
      chatHistory.push({ role: "user", content: message });
      chatHistory = chatHistory.slice(-10);
      chatInput.value = "";
      chatSend.disabled = true;
      chatStatus.textContent = "Baraka réfléchit…";

      try {
        const response = await fetch("https://baraka-ai.shebiche.workers.dev/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: chatHistory, workspace: workspaceForThisMessage })
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload.error || "Le service IA n'est pas encore disponible.");
        }
        if (!payload.reply || typeof payload.reply !== "string") {
          throw new Error("Baraka n'a pas reçu de réponse exploitable. Réessaie.");
        }
        chatHistory.push({ role: "assistant", content: payload.reply });
        chatHistory = chatHistory.slice(-10);
        addChatBubble(payload.reply, "assistant");
        showProposedActions(payload.actions);
        chatStatus.textContent = "Réponse générée. Vérifie les informations importantes.";
      } catch (error) {
        if (chatHistory[chatHistory.length - 1]?.role === "user") chatHistory.pop();
        addChatBubble(error.message || "Impossible de joindre Baraka IA pour le moment.", "system");
        chatStatus.textContent = "Vérifie que le Worker Cloudflare est déployé et que le service Workers AI est activé.";
      } finally {
        chatSend.disabled = false;
        chatInput.focus();
      }
    });
  }


  // HORAIRES DE PRIÈRE FACULTATIFS — aucune position n'est demandée avant activation.
  const prayerState = { enabled: false, coords: null, times: null };
  const prayerNames = [
    ["Fajr", "Fajr"], ["Dhuhr", "Dhohr"], ["Asr", "Asr"],
    ["Maghrib", "Maghrib"], ["Isha", "Isha"]
  ];
  const prayerStatus = $("prayerStatus");
  const prayerSettings = $("prayerSettings");
  const prayerResults = $("prayerResults");

  function setPrayerStatus(message) {
    if (prayerStatus) prayerStatus.textContent = message;
  }

  function displayPrayerTimes(payload) {
    const timings = payload?.data?.timings;
    if (!timings) throw new Error("Les horaires n'ont pas été reçus.");
    prayerState.times = timings;
    $("prayerDate").textContent = payload.data.date?.readable
      ? `Horaires calculés pour le ${payload.data.date.readable}`
      : "Horaires du jour";
    $("prayerList").innerHTML = prayerNames.map(([key, label]) => {
      const value = String(timings[key] || "").split(" ")[0];
      return `<div class="prayer-time"><span>${label}</span><strong>${esc(value || "—")}</strong></div>`;
    }).join("");
    prayerResults.classList.remove("hidden");
    setPrayerStatus("Horaires calculés selon ta position. Vérifie-les auprès de ta mosquée locale.");
  }

  async function loadPrayerTimes() {
    if (!prayerState.enabled || !prayerState.coords) return;
    setPrayerStatus("Récupération des horaires…");
    const method = encodeURIComponent($("prayerMethod").value);
    const school = encodeURIComponent($("prayerSchool").value);
    const { latitude, longitude } = prayerState.coords;
    const url = `https://api.aladhan.com/v1/timings?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&method=${method}&school=${school}`;
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Le service d'horaires est momentanément indisponible.");
    const payload = await response.json();
    if (payload.code !== 200) throw new Error("Impossible de calculer les horaires pour cette position.");
    displayPrayerTimes(payload);
  }

  function requestPrayerLocation() {
    if (!navigator.geolocation) {
      setPrayerStatus("La géolocalisation n'est pas disponible sur ce navigateur.");
      return;
    }
    setPrayerStatus("Autorise la position dans ton navigateur pour calculer les horaires.");
    navigator.geolocation.getCurrentPosition(async position => {
      prayerState.coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };
      try {
        await loadPrayerTimes();
      } catch (error) {
        setPrayerStatus(error.message || "Impossible de récupérer les horaires.");
      }
    }, error => {
      prayerState.enabled = false;
      prayerSettings.classList.add("hidden");
      $("disablePrayerTimes").classList.add("hidden");
      $("enablePrayerTimes").classList.remove("hidden");
      const messages = {
        1: "Autorisation de position refusée. Tu peux continuer à utiliser Baraka sans cette option.",
        2: "Position indisponible. Réessaie plus tard ou utilise le widget de ta mosquée.",
        3: "La demande de position a expiré. Réessaie quand tu veux."
      };
      setPrayerStatus(messages[error.code] || "Position non disponible. Cette option reste facultative.");
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 15 * 60 * 1000 });
  }

  $("enablePrayerTimes")?.addEventListener("click", () => {
    prayerState.enabled = true;
    $("enablePrayerTimes").classList.add("hidden");
    $("disablePrayerTimes").classList.remove("hidden");
    prayerSettings.classList.remove("hidden");
    requestPrayerLocation();
  });
  $("disablePrayerTimes")?.addEventListener("click", () => {
    prayerState.enabled = false;
    prayerState.coords = null;
    prayerState.times = null;
    prayerResults.classList.add("hidden");
    prayerSettings.classList.add("hidden");
    $("disablePrayerTimes").classList.add("hidden");
    $("enablePrayerTimes").classList.remove("hidden");
    setPrayerStatus("Option désactivée. Baraka ne demande plus ta position.");
  });
  $("refreshPrayerTimes")?.addEventListener("click", () => {
    if (prayerState.coords) loadPrayerTimes().catch(error => setPrayerStatus(error.message));
    else requestPrayerLocation();
  });
  $("prayerMethod")?.addEventListener("change", () => {
    if (prayerState.coords) loadPrayerTimes().catch(error => setPrayerStatus(error.message));
  });
  $("prayerSchool")?.addEventListener("change", () => {
    if (prayerState.coords) loadPrayerTimes().catch(error => setPrayerStatus(error.message));
  });

  $("planAroundPrayers")?.addEventListener("click", () => {
    if (!prayerState.times) return;
    const tasks = data.tasks.filter(t => !t.done).slice(0, 12).map(t => `- ${t.text}`).join("\n") || "Aucune tâche ouverte.";
    const notes = data.notes.slice(0, 8).map(n => `- ${n.text}`).join("\n") || "Aucune note récente.";
    const projects = data.projects.slice(0, 6).map(p => `- ${p.name}`).join("\n") || "Aucun projet enregistré.";
    const times = prayerNames.map(([key, label]) => `${label}: ${String(prayerState.times[key] || "non disponible").split(" ")[0]}`).join("\n");
    chatInput.value = `Aide-moi à organiser ma journée de façon réaliste, en tenant compte des horaires de prière ci-dessous si je souhaite les suivre. Ne suppose pas que je prie : cette organisation doit rester flexible et respectueuse. Garde des pauses et ne surcharge pas la journée.\n\nHoraires calculés (à vérifier localement) :\n${times}\n\nMes tâches ouvertes :\n${tasks}\n\nMes notes récentes :\n${notes}\n\nMes projets :\n${projects}\n\nPropose un planning souple avec des blocs de temps et une prochaine petite action.`;
    chatInput.focus();
    chatStatus.textContent = "Le contexte est préparé dans le message. Relis-le : rien ne sera envoyé avant que tu appuies sur Envoyer.";
    document.querySelector(".ai-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // MAWAQIT : choix facultatif, mémorisé uniquement sur cet appareil.
  const MAWAQIT_KEY = "baraka.mawaqit.mosqueUrl";
  const mawaqitInput = $("mawaqitMosqueUrl");
  const mawaqitStatus = $("mawaqitStatus");

  function officialMawaqitUrl(input) {
    let url;
    try { url = new URL(String(input || "").trim()); }
    catch { throw new Error("Colle d’abord l’adresse de la page de ta mosquée."); }
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || !(host === "mawaqit.net" || host.endsWith(".mawaqit.net"))) {
      throw new Error("Le lien doit commencer par https:// et venir de mawaqit.net.");
    }
    return url;
  }
  function setMawaqitStatus(message) {
    if (mawaqitStatus) mawaqitStatus.textContent = message;
  }
  try {
    const savedMosque = localStorage.getItem(MAWAQIT_KEY);
    if (savedMosque && mawaqitInput) {
      mawaqitInput.value = savedMosque;
      setMawaqitStatus("Ta mosquée est enregistrée sur cet appareil.");
    }
  } catch {}

  $("saveMawaqitMosque")?.addEventListener("click", () => {
    try {
      const url = officialMawaqitUrl(mawaqitInput?.value);
      localStorage.setItem(MAWAQIT_KEY, url.href);
      mawaqitInput.value = url.href;
      setMawaqitStatus("Mosquée enregistrée sur cet appareil.");
    } catch (error) { setMawaqitStatus(error.message || "Impossible d’enregistrer ce lien."); }
  });
  $("openMawaqitMosque")?.addEventListener("click", () => {
    try {
      const raw = mawaqitInput?.value.trim() || localStorage.getItem(MAWAQIT_KEY) || "";
      const url = raw ? officialMawaqitUrl(raw) : new URL("https://mawaqit.net/");
      window.open(url.href, "_blank", "noopener,noreferrer");
      if (!raw) setMawaqitStatus("MAWAQIT est ouvert : recherche le nom de ta mosquée.");
    } catch (error) { setMawaqitStatus(error.message || "Vérifie le lien de ta mosquée."); }
  });
  $("clearMawaqitMosque")?.addEventListener("click", () => {
    try { localStorage.removeItem(MAWAQIT_KEY); } catch {}
    if (mawaqitInput) mawaqitInput.value = "";
    setMawaqitStatus("Ton choix a été effacé de cet appareil.");
  });
  $("showMawaqitWidget")?.addEventListener("click", () => {
    try {
      const url = officialMawaqitUrl($("mawaqitWidgetUrl")?.value);
      $("mawaqitFrame").src = url.href;
      $("mawaqitFrameWrap").classList.remove("hidden");
      setMawaqitStatus("Widget chargé. Si l’affichage est bloqué, utilise « Ouvrir ma mosquée ».");
    } catch (error) { setMawaqitStatus(error.message || "Colle le lien du widget officiel fourni par MAWAQIT."); }
  });

  
  // SAUVEGARDE — export et restauration des données personnelles locales.
  const backupStatus = $("backupStatus");
  const backupInput = $("backupFile");
  function setBackupStatus(message) {
    if (backupStatus) backupStatus.textContent = message;
  }
  $("exportBackup")?.addEventListener("click", () => {
    try {
      const payload = {
        format: "baraka-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        data
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `baraka-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setBackupStatus("Sauvegarde téléchargée. Garde ce fichier dans un endroit sûr.");
    } catch {
      setBackupStatus("La sauvegarde n'a pas pu être créée. Vérifie l'espace disponible sur ton appareil.");
    }
  });
  backupInput?.addEventListener("change", async () => {
    const file = backupInput.files?.[0];
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("Ce fichier dépasse la limite de 2 Mo.");
      const parsed = JSON.parse(await file.text());
      const incoming = parsed?.format === "baraka-backup" ? parsed.data : parsed;
      const validList = (value, kind) => Array.isArray(value) && value.length <= 500 &&
        value.every(item => item && typeof item === "object" &&
          typeof item.id === "string" && item.id.length <= 100 &&
          typeof item.created === "string" && item.created.length <= 100 &&
          (kind === "project"
            ? typeof item.name === "string" && item.name.length <= 500
            : typeof item.text === "string" && item.text.length <= 5000) &&
          (kind !== "task" || typeof item.done === "boolean"));
      if (!incoming || !validList(incoming.notes, "note") ||
          !validList(incoming.tasks, "task") || !validList(incoming.projects, "project")) {
        throw new Error("Le fichier ne correspond pas à une sauvegarde BARAKA valide.");
      }
      if (!window.confirm("Remplacer les notes, tâches et projets de cet appareil par cette sauvegarde ? Pense à exporter l'état actuel avant de continuer.")) return;
      const restored = {
        notes: incoming.notes,
        tasks: incoming.tasks,
        projects: incoming.projects
      };
      localStorage.setItem(KEY, JSON.stringify(restored));
      data = restored;
      save();
      setBackupStatus("Sauvegarde restaurée sur cet appareil.");
    } catch (error) {
      setBackupStatus(error.message || "Impossible de lire cette sauvegarde.");
    } finally {
      backupInput.value = "";
    }
  });

  if("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  }

  // BARAKA INITIATIVE — suggestions locales basées sur les données déjà enregistrées.
  const initiativeMessage = $("initiativeMessage");
  const initiativeStatus = $("initiativeStatus");
  const suggestionPool = [
    "Choisis une seule petite action qui ferait avancer un de tes projets.",
    "Relis une note récente : y a-t-il une idée que tu peux transformer en tâche ?",
    "Prends un instant pour vérifier si tes priorités correspondent toujours à ce qui compte pour toi.",
    "Tu peux avancer sans tout faire aujourd'hui : sélectionne la prochaine étape la plus simple."
  ];

  function buildInitiative() {
    const openTasks = data.tasks.filter(t => !t.done);
    const recentNote = data.notes[0];
    const project = data.projects[0];

    if (openTasks.length) {
      return `Tu as ${openTasks.length} tâche${openTasks.length > 1 ? "s" : ""} en attente. Une bonne prochaine étape serait : « ${openTasks[0].text} ». Veux-tu commencer par celle-ci ?`;
    }
    if (project) {
      return `Ton projet « ${project.name} » est enregistré. Quelle est la plus petite action concrète pour le faire avancer aujourd'hui ?`;
    }
    if (recentNote) {
      return `Tu as récemment noté : « ${recentNote.text} ». Souhaites-tu en faire une tâche ou approfondir cette idée ?`;
    }
    return suggestionPool[new Date().getDate() % suggestionPool.length];
  }

  function refreshInitiative() {
    if (initiativeMessage) initiativeMessage.textContent = buildInitiative();
  }

  $("refreshInitiative")?.addEventListener("click", refreshInitiative);
  refreshInitiative();

  $("enableNotifications")?.addEventListener("click", async () => {
    if (!("Notification" in window)) {
      initiativeStatus.textContent = "Les notifications ne sont pas prises en charge par ce navigateur.";
      return;
    }
    if (!("serviceWorker" in navigator)) {
      initiativeStatus.textContent = "Le service worker est indisponible dans ce navigateur.";
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        initiativeStatus.textContent = "Autorisation non accordée. Tu peux la modifier dans les réglages de ton iPhone.";
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification("Baraka Initiative", {
        body: buildInitiative(),
        tag: "baraka-initiative-test"
      });
      initiativeStatus.textContent = "Autorisation accordée. Une notification de test vient d'être envoyée.";
    } catch (error) {
      initiativeStatus.textContent = "Impossible d'afficher la notification. Vérifie que Baraka est installé sur l'écran d'accueil et réessaie.";
    }
  });

})();