const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const SYSTEM_PROMPT = `Tu es Baraka, un assistant personnel francophone, clair, calme et respectueux.
Aide l'utilisateur à clarifier ses idées, organiser son quotidien et préparer des étapes réalistes.
Réponds en français sauf demande contraire. Sois utile et concis.
N'affirme jamais être humain, ne prétends pas avoir accès au téléphone, aux fichiers, aux notes ou aux comptes de l'utilisateur.
Tu ne peux agir que sur le texte fourni dans cette conversation : ne prétends pas avoir créé un rappel, modifié une tâche ou effectué une action externe.
Ne demande pas de mots de passe, de clés API, d'adresse complète ou d'autres informations sensibles.
Pour les sujets médicaux, juridiques, religieux ou financiers importants, donne des informations générales prudentes et conseille de vérifier auprès d'une personne qualifiée.
Si tu n'es pas sûr, dis-le clairement.`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, aiAvailable: Boolean(env.AI) });
    }

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return json({ error: "Méthode non autorisée." }, 405);
      }
      if (!env.AI || typeof env.AI.run !== "function") {
        return json({ error: "Le service Workers AI n'est pas encore activé sur ce Worker." }, 503);
      }

      let rawBody;
      try {
        rawBody = await request.text();
      } catch {
        return json({ error: "Requête illisible." }, 400);
      }
      if (new TextEncoder().encode(rawBody).byteLength > 24000) {
        return json({ error: "Message trop volumineux." }, 413);
      }

      let body;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return json({ error: "Requête illisible." }, 400);
      }

      if (!Array.isArray(body.messages) || body.messages.length < 1) {
        return json({ error: "Écris un message avant d'envoyer." }, 400);
      }

      const messages = body.messages.slice(-10).map((item) => {
        if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") return null;
        const content = item.content.trim();
        if (!content || content.length > 1600) return null;
        return { role: item.role, content };
      });

      if (messages.some((item) => item === null) || messages[messages.length - 1]?.role !== "user") {
        return json({ error: "Format de conversation invalide." }, 400);
      }

      try {
        const result = await env.AI.run(MODEL, {
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages
          ],
          max_tokens: 650
        });

        const reply = typeof result === "string"
          ? result
          : (result?.response || result?.choices?.[0]?.message?.content || "");

        if (typeof reply !== "string" || !reply.trim()) {
          return json({ error: "Le modèle n'a pas renvoyé de réponse. Réessaie dans un instant." }, 502);
        }
        return json({ reply: reply.trim() });
      } catch (error) {
        return json({ error: "Le service IA a rencontré un problème. Vérifie l'activation et les limites Workers AI, puis réessaie." }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "Route API introuvable." }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
