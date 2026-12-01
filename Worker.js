
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "https://dias384.github.io",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    };

    const json = (data, status = 200) =>
      Response.json(data, { status, headers: cors });

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === "GET") {
      return json({
        status: "ok",
        assistant: "Baraka",
        message: "Le serveur Baraka est prêt."
      });
    }

    if (request.method !== "POST") {
      return json({ error: "Méthode non autorisée." }, 405);
    }

    try {
      const rawBody = await request.text();

      if (new TextEncoder().encode(rawBody).length > 24 * 1024) {
        return json({ error: "Requête trop volumineuse." }, 413);
      }

      let body;

      try {
        body = JSON.parse(rawBody);
      } catch {
        return json({ error: "Format de requête invalide." }, 400);
      }

      if (!Array.isArray(body.messages) || !body.messages.length) {
        return json({ error: "Message manquant." }, 400);
      }

      const messages = body.messages
        .filter(m =>
          m &&
          ["user", "assistant"].includes(m.role) &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
        )
        .slice(-10)
        .map(m => ({
          role: m.role,
          content: m.content.slice(0, 3000)
        }));

      if (messages[messages.length - 1]?.role !== "user") {
        return json({ error: "Message utilisateur manquant." }, 400);
      }

      const result = await env.AI.run(
        "@cf/meta/llama-3.1-8b-instruct-fast",
        {
          messages: [
            {
              role: "system",
              content: "Tu es Baraka, un assistant personnel bienveillant, intelligent et utile. Tu réponds en français, clairement et naturellement. Tu aides à organiser les idées, les projets et les tâches. Tu respectes la foi de l'utilisateur sans prétendre parler au nom de Dieu. Tu es honnête, respectueux et concis."
            },
            ...messages
          ],
          max_tokens: 700
        }
      );

      return json({
        reply: result.response || result.output_text || "Je n'ai pas pu répondre."
      });

    } catch (error) {
      return json({
        error: "Erreur du serveur IA. Vérifie la configuration."
      }, 500);
    }
  }
};
