const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const SYSTEM_PROMPT = `Tu es Baraka, un agent personnel francophone, clair, calme et respectueux.
Tu aides à clarifier, planifier et organiser. Réponds en français sauf demande contraire.
Tu peux utiliser les outils pour consulter le contexte explicitement partagé et préparer des propositions.
Les outils de création ne modifient jamais directement les données : ils préparent une action qui doit être confirmée par l'utilisateur dans l'interface.
N'affirme jamais avoir exécuté une action qui n'a pas été confirmée.
Respecte la confidentialité : n'utilise le contexte personnel que s'il est fourni pour ce message.
Pour les questions religieuses, n'invente jamais de versets, hadiths ou avis juridiques. Signale les incertitudes et recommande une personne qualifiée pour les questions complexes.
Pour les sujets médicaux, juridiques ou financiers importants, reste général et prudent.
Ne demande jamais de mots de passe, clés API ou données sensibles.`;

const TOOLS = [
  { name: "get_workspace_overview", description: "Consulter les notes, tâches et projets que l'utilisateur a explicitement choisi de partager pour ce message.", parameters: { type: "object", properties: {}, additionalProperties: false } },
  { name: "propose_task", description: "Préparer une proposition d'ajout de tâche. L'utilisateur devra confirmer dans l'interface.", parameters: { type: "object", properties: { text: { type: "string", description: "Intitulé clair de la tâche, maximum 500 caractères." } }, required: ["text"], additionalProperties: false } },
  { name: "propose_note", description: "Préparer une proposition d'ajout de note. L'utilisateur devra confirmer dans l'interface.", parameters: { type: "object", properties: { text: { type: "string", description: "Contenu de la note, maximum 5000 caractères." } }, required: ["text"], additionalProperties: false } },
  { name: "propose_project", description: "Préparer une proposition de création de projet. L'utilisateur devra confirmer dans l'interface.", parameters: { type: "object", properties: { name: { type: "string", description: "Nom du projet, maximum 80 caractères." } }, required: ["name"], additionalProperties: false } }
];

const ALLOWED_ORIGIN = "https://dias384.github.io";
function corsHeaders(origin) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  });
  if (origin === ALLOWED_ORIGIN) headers.set("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  return headers;
}
function json(data, status = 200, origin = "") {
  const headers = corsHeaders(origin);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}
function safeWorkspace(value) {
  if (!value || typeof value !== "object") return null;
  const pick = (list, kind) => Array.isArray(list) ? list.slice(0, 40).filter(x => x && typeof x === "object").map(x => ({
    text: String(kind === "project" ? x.name || "" : x.text || "").slice(0, 240),
    done: kind === "task" ? Boolean(x.done) : undefined
  })) : [];
  return { notes: pick(value.notes, "note"), tasks: pick(value.tasks, "task"), projects: pick(value.projects, "project") };
}
function runTool(name, args, workspace, actions) {
  if (name === "get_workspace_overview") {
    return workspace ? { shared: true, ...workspace } : { shared: false, message: "Aucun espace personnel n'a été partagé pour ce message." };
  }
  if (name === "propose_task" && typeof args?.text === "string" && args.text.trim()) {
    const action = { type: "task", text: args.text.trim().slice(0, 500) }; actions.push(action); return { proposed: true, action };
  }
  if (name === "propose_note" && typeof args?.text === "string" && args.text.trim()) {
    const action = { type: "note", text: args.text.trim().slice(0, 5000) }; actions.push(action); return { proposed: true, action };
  }
  if (name === "propose_project" && typeof args?.name === "string" && args.name.trim()) {
    const action = { type: "project", name: args.name.trim().slice(0, 80) }; actions.push(action); return { proposed: true, action };
  }
  return { error: "Outil ou paramètres invalides." };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (url.pathname.startsWith("/api/") && request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (url.pathname === "/api/health" && request.method === "GET") return json({ ok: true, aiAvailable: Boolean(env.AI), agentTools: true }, 200, origin);
    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") return json({ error: "Méthode non autorisée." }, 405, origin);
      if (!env.AI || typeof env.AI.run !== "function") return json({ error: "Le service Workers AI n'est pas activé sur ce Worker." }, 503, origin);
      let body;
      try {
        const raw = await request.text();
        if (new TextEncoder().encode(raw).byteLength > 30000) return json({ error: "Requête trop volumineuse." }, 413, origin);
        body = JSON.parse(raw);
      } catch { return json({ error: "Requête illisible." }, 400, origin); }
      if (!Array.isArray(body.messages) || !body.messages.length) return json({ error: "Écris un message avant d'envoyer." }, 400, origin);
      const messages = body.messages.slice(-10).map(item => {
        if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") return null;
        const content = item.content.trim();
        return content && content.length <= 1600 ? { role: item.role, content } : null;
      });
      if (messages.some(x => !x) || messages[messages.length - 1]?.role !== "user") return json({ error: "Format de conversation invalide." }, 400, origin);
      const workspace = safeWorkspace(body.workspace);
      const actions = [];
      const prompt = [{ role: "system", content: SYSTEM_PROMPT }, ...messages];
      try {
        let reply = "";
        for (let step = 0; step < 3; step++) {
          const result = await env.AI.run(MODEL, { messages: prompt, tools: TOOLS, max_completion_tokens: 700, temperature: 0.3, chat_template_kwargs: { enable_thinking: false } });
          const calls = Array.isArray(result?.tool_calls) ? result.tool_calls : [];
          const textReply = result?.response || result?.choices?.[0]?.message?.content || "";
          if (!calls.length) { reply = typeof result === "string" ? result : textReply; break; }
          for (const call of calls.slice(0, 3)) {
            const name = call.name;
            let args = call.arguments || {};
            if (typeof args === "string") { try { args = JSON.parse(args); } catch { args = {}; } }
            const toolResult = runTool(name, args, workspace, actions);
            prompt.push({ role: "assistant", content: JSON.stringify(call) });
            prompt.push({ role: "tool", content: JSON.stringify(toolResult) });
          }
          if (step === 2) {
            const final = await env.AI.run(MODEL, { messages: prompt, max_completion_tokens: 700, temperature: 0.3 });
            reply = final?.response || final?.choices?.[0]?.message?.content || "";
          }
        }
        if (typeof reply !== "string" || !reply.trim()) return json({ error: "Baraka n'a pas reçu de réponse exploitable. Réessaie." }, 502, origin);
        return json({ reply: reply.trim(), actions }, 200, origin);
      } catch (error) {
        return json({ error: "Le service IA a rencontré un problème. Vérifie Workers AI et réessaie." }, 502, origin);
      }
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "Route API introuvable." }, 404, origin);
    return env.ASSETS.fetch(request);
  }
};