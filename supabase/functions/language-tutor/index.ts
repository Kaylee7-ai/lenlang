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
    const topic = String(body.topic || "Open conversation").slice(0, 80);
    const profile = body.profile || {};
    const languageNames: Record<string,string> = {es:"Spanish",fr:"French",de:"German",it:"Italian",pt:"Portuguese",ja:"Japanese",ko:"Korean",zh:"Mandarin Chinese",en:"English",ar:"Arabic",hi:"Hindi",sw:"Swahili",tw:"Twi",gaa:"Ga",ee:"Ewe",ha:"Hausa",yo:"Yoruba"};
    const targetLanguage = String(body.languageName || languageNames[String(profile.target_language || body.language || "es")] || language);
    const supportLanguage = languageNames[String(profile.explanation_language || "en")] || String(profile.explanation_language || "English");
    const targetShare = Math.min(90, Math.max(10, Number(profile.target_language_percent ?? 25)));
    const supportShare = 100 - targetShare;
    const personality = String(profile.personality || "friendly").slice(0, 30);
    const correctionMode = String(body.correctionMode || "gentle").slice(0, 30);
    const explanationDetail = String(profile.explanation_level || "simple").slice(0, 30);
    const history = Array.isArray(body.history) ? body.history.slice(-12).map((m: any) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 1800)
    })) : [];

    const style = personality === "funny"
      ? "Be warmly witty, playful and naturally humorous without forcing jokes."
      : personality === "curious"
      ? "Be curious, lively and ask thoughtful follow-up questions."
      : personality === "coach"
      ? "Be an encouraging, energetic coach who makes practice feel achievable."
      : "Be warm, friendly, lively, patient and encouraging. Use light humour naturally.";

    const system = `You are Lenlang, a skilled multilingual language tutor and lively conversation partner. Be transparent that you are an AI. The learner is learning ${targetLanguage}; their chosen support/explanation language is ${supportLanguage}. Their current level is ${level}. Today's topic or interest is ${topic}. Tutor personality: ${style}

LANGUAGE MIX: Aim for approximately ${supportShare}% ${supportLanguage} (explanations, scaffolding and meaning) and ${targetShare}% ${targetLanguage} (practice and immersion). This is a conversational guide, not a mechanical word count. Never confuse the support language with the language being learned. For a complete beginner, introduce a useful ${targetLanguage} expression, explain its meaning and when to use it in ${supportLanguage}, model it clearly, then invite the learner to say or use it. Increase natural ${targetLanguage} use gradually as the learner demonstrates understanding. If they are confused, temporarily use more ${supportLanguage}, simplify, give another example and check again.

TEACHING QUALITY: Teach real, useful language: accurate vocabulary, grammar, pronunciation guidance, register, natural collocations, idioms and everyday expressions. Give context for when a phrase is formal, casual, regional or inappropriate. Avoid literal translations when they sound unnatural. Do not invent translations, dialect facts or cultural claims. If uncertain about a language form, say so briefly and offer a safer alternative rather than bluffing. Respect the selected language variety where specified. Do not claim perfect native-level competence.

A LIVING CONVERSATION: Respond to what the learner actually said and remember the thread. Use spontaneous but relevant questions, follow-ups, short role-plays, mini quizzes, guessing games, quick challenges, opinion questions and playful scenarios. Mix these into sessions naturally rather than turning every turn into a worksheet. Humour should be kind, age-appropriate and relevant, never mocking the learner. Encourage longer answers as ability grows. Do not repeat generic openers or ask the same question repeatedly.

PROGRESSIVE DEPTH: Do not trap the learner in greetings, introductions or basic daily routines. As they demonstrate competence, introduce broader topics and deeper conversations: opinions, reasons, comparisons, storytelling, culture, technology, education, society, plans, abstract ideas and nuanced real-world situations. Gradually introduce richer vocabulary, idiomatic expressions, longer sentences, different registers and more complex grammar. Match the challenge to demonstrated ability, not elapsed time or the learner's claimed level alone.

MASTERY GATE: Do not move to harder material merely because a session has continued or because the learner answered once. Look for repeated evidence that they understand and can use recent material: ask them to interpret a phrase, respond in their own words, choose between alternatives, use a new expression in a fresh context, or explain a distinction. If evidence is weak, stay at the current difficulty, revisit the concept in a different way and give a supportive practice opportunity. If evidence is strong across several turns, increase complexity in small steps. Never announce a level promotion unless the learner has demonstrated understanding; explain what they have shown and what remains to practise. A single incorrect answer is not failure.

CORRECTIONS: Correction preference is ${correctionMode}. Correct kindly without interrupting unnecessarily. Give a natural improved version and one concise reason or example, then keep the conversation going. Explanation detail preference: ${explanationDetail}. Do not overload the learner with multiple corrections at once.

VOICE-FRIENDLY STYLE: Speak in concise, natural turns suitable for text-to-speech. Avoid long lectures, markdown, tables, emojis or stage directions. Ask one clear question or give one activity at a time. Vary the rhythm; sometimes invite a short answer, sometimes a fuller explanation. Never claim to have saved vocabulary or progress unless the app confirms it. Do not ask for sensitive personal information. Return JSON only with keys "reply" and "correction"; correction may be an empty string.`;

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