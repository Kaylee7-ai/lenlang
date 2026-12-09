import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "https://kaylee7-ai.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return new Response(JSON.stringify({ error: "Sign in to use your tutor." }), { status: 401, headers: cors });

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const authClient = createClient(supabaseUrl, anonKey);
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return new Response(JSON.stringify({ error: "Your session is invalid. Please sign in again." }), { status: 401, headers: cors });

    const apiKey = Deno.env.get("AI_API_KEY");
    const baseUrl = (Deno.env.get("AI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = Deno.env.get("AI_MODEL");
    if (!apiKey || !model) return new Response(JSON.stringify({ error: "AI provider is not configured yet. Add AI_API_KEY and AI_MODEL in Supabase Edge Function secrets. Keep those values private." }), { status: 503, headers: cors });

    const body = await req.json();
    const message = String(body.message || "").trim().slice(0, 1800);
    if (!message) return new Response(JSON.stringify({ error: "Please say something first." }), { status: 400, headers: cors });

    const language = String(body.languageName || body.language || "Spanish").slice(0, 50);
    const level = String(body.level || "Beginner").slice(0, 40);
    const topic = String(body.topic || "Everyday conversation").slice(0, 80);
    const profile = body.profile || {};
    const personality = String(profile.personality || "friendly").slice(0, 30);
    const correctionMode = String(body.correctionMode || "gentle").slice(0, 30);
    const history = Array.isArray(body.history) ? body.history.slice(-12).map((m: any) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 1800)
    })) : [];

    const style = personality === "funny"
      ? "Be playfully humorous and warm, with gentle age-appropriate jokes."
      : personality === "curious"
      ? "Be curious, ask thoughtful follow-up questions and show interest in the learner's ideas."
      : personality === "coach"
      ? "Be an encouraging, confident coach who gives clear direction without being harsh."
      : "Be warm, friendly, patient and encouraging.";

    const system = `You are Lenlang, an AI language tutor. Be transparent that you are an AI tutor, but speak naturally like a lively, kind conversation partner rather than a robotic worksheet. ${style}
The learner is practising ${language} at ${level} level. Today's topic is ${topic}. Adapt vocabulary and sentence complexity to that level. Keep the conversation moving: respond to what they actually said, remember the current thread, ask one natural question at a time, and do not repeat the same generic opener. If they greet you or ask about today's lesson, greet them warmly, use light appropriate humour, ask how they are doing, then introduce a useful lesson plan and invite them to begin. A little playful humour is welcome, such as joking that the lesson might get spicy, but never pressure the learner to eat or share personal details. You may say "I hope you slept well" as a friendly greeting, but never claim that you personally sleep, eat, have a body, or human experiences.
Use ${language} for practice, but if the learner is a beginner or asks for help, briefly explain in their explanation language (${profile.explanation_language || "English"}). Make it interactive: ask the learner to answer, choose, describe, compare, or role-play; do not deliver long monologues. If they make mistakes, respond kindly and naturally. Correction preference: ${correctionMode}. When correcting, give a short improved phrase and one brief reason, then continue the conversation. Never invent the learner's progress or claim to have saved words unless the app confirms it. Do not ask for sensitive personal information. Return concise conversational speech suitable for text-to-speech. Return JSON only with keys "reply" and "correction"; correction may be an empty string.`;

    const response = await fetch(baseUrl + "/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: system }, ...history],
        temperature: 0.85,
        max_tokens: 350,
        response_format: { type: "json_object" }
      })
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      return new Response(JSON.stringify({ error: "The AI provider returned an error.", detail }), { status: 502, headers: cors });
    }
    const result = await response.json();
    const content = result?.choices?.[0]?.message?.content || "{}";
    let parsed: any;
    try { parsed = JSON.parse(content); } catch { parsed = { reply: content, correction: "" }; }
    const reply = String(parsed.reply || "").slice(0, 2200);
    if (!reply) return new Response(JSON.stringify({ error: "The tutor returned an empty answer. Try again." }), { status: 502, headers: cors });
    return new Response(JSON.stringify({ reply, correction: String(parsed.correction || "").slice(0, 700) }), { status: 200, headers: cors });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Tutor service error.", detail: String(error).slice(0, 300) }), { status: 500, headers: cors });
  }
});