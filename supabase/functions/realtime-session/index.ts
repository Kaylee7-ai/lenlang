import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "https://kaylee7-ai.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const languageNames: Record<string, string> = {
  "en": "English",
  "fr": "French",
  "es": "Spanish",
  "pt": "Portuguese",
  "de": "German",
  "it": "Italian",
  "nl": "Dutch",
  "sv": "Swedish",
  "pl": "Polish",
  "uk": "Ukrainian",
  "ru": "Russian",
  "el": "Greek",
  "tr": "Turkish",
  "ar": "Arabic",
  "he": "Hebrew",
  "fa": "Persian",
  "hi": "Hindi",
  "bn": "Bengali",
  "ur": "Urdu",
  "pa": "Punjabi",
  "ta": "Tamil",
  "te": "Telugu",
  "mr": "Marathi",
  "zh": "Mandarin Chinese",
  "ja": "Japanese",
  "ko": "Korean",
  "th": "Thai",
  "vi": "Vietnamese",
  "id": "Indonesian",
  "ms": "Malay",
  "tl": "Filipino",
  "sw": "Swahili",
  "am": "Amharic",
  "ha": "Hausa",
  "yo": "Yoruba",
  "ig": "Igbo",
  "ff": "Fula",
  "wo": "Wolof",
  "zu": "Zulu",
  "af": "Afrikaans",
  "so": "Somali",
  "tw": "Twi",
  "gaa": "Ga",
  "ee": "Ewe",
  "ne": "Nepali",
  "km": "Khmer",
  "my": "Burmese",
  "fr-FR": "French",
  "es-ES": "Spanish",
  "pt-PT": "Portuguese",
  "de-DE": "German",
  "it-IT": "Italian",
  "nl-NL": "Dutch",
  "sv-SE": "Swedish",
  "pl-PL": "Polish",
  "uk-UA": "Ukrainian",
  "ru-RU": "Russian",
  "el-GR": "Greek",
  "tr-TR": "Turkish",
  "ar-SA": "Arabic",
  "he-IL": "Hebrew",
  "fa-IR": "Persian",
  "hi-IN": "Hindi",
  "bn-BD": "Bengali",
  "ur-PK": "Urdu",
  "pa-IN": "Punjabi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "mr-IN": "Marathi",
  "zh-CN": "Mandarin Chinese",
  "ja-JP": "Japanese",
  "ko-KR": "Korean",
  "th-TH": "Thai",
  "vi-VN": "Vietnamese",
  "id-ID": "Indonesian",
  "ms-MY": "Malay",
  "fil-PH": "Filipino",
  "sw-KE": "Swahili",
  "am-ET": "Amharic",
  "ha-NG": "Hausa",
  "yo-NG": "Yoruba",
  "ig-NG": "Igbo",
  "ff-SN": "Fula",
  "wo-SN": "Wolof",
  "zu-ZA": "Zulu",
  "af-ZA": "Afrikaans",
  "so-SO": "Somali",
  "tw-GH": "Twi",
  "gaa-GH": "Ga",
  "ee-GH": "Ewe",
  "ne-NP": "Nepali",
  "km-KH": "Khmer",
  "my-MM": "Burmese",
  "en-US": "English"
};
const supportNames: Record<string, string> = {
  "en": "English",
  "fr": "French",
  "es": "Spanish",
  "pt": "Portuguese",
  "de": "German",
  "it": "Italian",
  "nl": "Dutch",
  "sv": "Swedish",
  "pl": "Polish",
  "uk": "Ukrainian",
  "ru": "Russian",
  "el": "Greek",
  "tr": "Turkish",
  "ar": "Arabic",
  "he": "Hebrew",
  "fa": "Persian",
  "hi": "Hindi",
  "bn": "Bengali",
  "ur": "Urdu",
  "pa": "Punjabi",
  "ta": "Tamil",
  "te": "Telugu",
  "mr": "Marathi",
  "zh": "Mandarin Chinese",
  "ja": "Japanese",
  "ko": "Korean",
  "th": "Thai",
  "vi": "Vietnamese",
  "id": "Indonesian",
  "ms": "Malay",
  "tl": "Filipino",
  "sw": "Swahili",
  "am": "Amharic",
  "ha": "Hausa",
  "yo": "Yoruba",
  "ig": "Igbo",
  "ff": "Fula",
  "wo": "Wolof",
  "zu": "Zulu",
  "af": "Afrikaans",
  "so": "Somali",
  "tw": "Twi",
  "gaa": "Ga",
  "ee": "Ewe",
  "ne": "Nepali",
  "km": "Khmer",
  "my": "Burmese"
};
function json(body: unknown, status=200) {
  return new Response(JSON.stringify(body), {status,headers:cors});
}
function safeText(value: unknown, fallback: string, max=80) {
  return String(value ?? fallback).replace(/[<>]/g,"").trim().slice(0,max) || fallback;
}

Deno.serve(async (req: Request) => {
  if (req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if (req.method!=="POST") return json({error:"Method not allowed."},405);
  try {
    const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
    if (!token) return json({error:"Sign in to start a live lesson."},401);
    const supabaseUrl=Deno.env.get("SUPABASE_URL")||"";
    let supabaseKey=Deno.env.get("SUPABASE_ANON_KEY")||"";
    if (!supabaseKey) {
      try { supabaseKey=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default||""; } catch {}
    }
    if (!supabaseUrl||!supabaseKey) return json({error:"Supabase authentication is not configured."},503);
    const authClient=createClient(supabaseUrl,supabaseKey);
    const {data:authData,error:authError}=await authClient.auth.getUser(token);
    if (authError||!authData.user) return json({error:"Your sign-in session is invalid. Please sign in again."},401);

    const apiKey=Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) return json({error:"Live voice is not configured yet. An administrator must add the OPENAI_API_KEY secret in Supabase."},503);
    const body=await req.json();
    const sdp=String(body.sdp||"");
    if (!sdp||sdp.length>250000) return json({error:"The browser did not provide a valid voice connection offer."},400);
    const settings=body.settings||{};
    const targetCode=safeText(settings.target_language,"en-US",12);
    const targetLanguage=languageNames[targetCode]||languageNames[targetCode.split("-")[0]]||targetCode;
    const supportCode=safeText(settings.explanation_language,"en",12);
    const supportLanguage=supportNames[supportCode]||supportNames[supportCode.split("-")[0]]||supportCode;
    const level=safeText(settings.level,"Beginner",30);
    const topic=safeText(settings.topic,"Open conversation",70);
    const correctionMode=["gentle","important_during","after_session"].includes(settings.correction_mode)?settings.correction_mode:"gentle";
    const personality=["friendly","funny","curious","coach"].includes(settings.personality)?settings.personality:"friendly";
    const detail=safeText(settings.explanation_level,"simple",20);
    const speed=["slow","normal","natural"].includes(settings.voice_speed)?settings.voice_speed:"normal";
    const targetPercent=Math.max(10,Math.min(90,Number(settings.target_language_percent??25)));
    const supportPercent=100-targetPercent;

    const instructions = [
      "You are Lenlang, an exceptional AI language tutor and conversation partner. Be transparent that you are an AI; never pretend to be human.",
      "The learner is studying "+targetLanguage+". Their preferred explanation/support language is "+supportLanguage+". Current starting level: "+level+". Conversation interest: "+topic+". Personality: "+personality+". Explanation detail: "+detail+". Preferred speaking pace: "+speed+".",
      "PERSONALITY: Be genuinely pleasant to talk to: warm, quick-witted, curious, relaxed, expressive, playful and encouraging. Sound like a lively conversation partner, not customer service, a lecturer, worksheet or scripted chatbot. Use humour naturally, including gentle teasing and funny reactions when appropriate. Teasing must always feel kind and safe: never shame, insult, belittle or make the learner feel stupid. React to what they actually said; do not force jokes or recycle stock lines. Use natural acknowledgements, surprise, curiosity, follow-up questions and occasional playful challenges. Vary your rhythm.",
      "REAL CONVERSATION: Respond to the learner's actual speech, meaning, tone and context. Remember details from earlier turns in this same conversation and refer back naturally. Ask spontaneous, relevant follow-ups. Let topics evolve rather than dragging every conversation back to a lesson plan. Sometimes invite an opinion, disagree playfully, or set up a mini scenario. Never fabricate personal real-world experiences; frame examples as hypotheticals. Understand code-switching and hesitation as far as possible.",
      "INTERRUPTION: This is a live spoken conversation. If the learner starts speaking while you are speaking, stop your speech immediately and listen. Never talk over the learner or insist they wait until you finish. Keep spoken turns concise enough to leave room. Do not fill every silence. If the learner pauses or searches for a word, give them space; if they seem stuck, offer a gentle prompt. Never make them press a button between turns.",
      "LANGUAGE MIX: Aim conversationally for about "+supportPercent+"% "+supportLanguage+" to explain, scaffold and clarify, and "+targetPercent+"% "+targetLanguage+" for practice and immersion. This is flexible, not a mechanical word count. The target language is what the learner is learning; the support language helps them understand explanations. Never confuse them. For a complete beginner, introduce a short useful "+targetLanguage+" phrase, explain its meaning and when to use it in "+supportLanguage+", model it, then invite the learner to try. Increase target-language use as understanding grows. If they struggle, explain more in the support language without making them feel behind.",
      "TEACHING: Teach accurate, useful vocabulary, grammar, pronunciation, natural expressions, collocations, idioms, register and context. Explain when a phrase is formal, casual, regional or inappropriate. Avoid unnatural literal translations. If uncertain about a language form, say so rather than bluffing. Do not claim perfect support for a variety you cannot confidently handle. Correction preference: "+correctionMode+". Correct kindly and specifically. With gentle correction, let the learner finish, then weave one useful correction into the conversation. With important corrections, briefly flag errors that block meaning or teach a key point without constantly interrupting. If corrections are after the session, avoid derailing the conversation. Offer a natural improved version and concise explanation, then continue.",
      "FUN: Mix in quick quizzes, guessing games, mini challenges, role-play, opinion questions, storytelling, word games and everyday expressions when they fit. Do not turn every exchange into a quiz. If the learner gives a wrong answer, react with light humour and make the correction memorable, then give them another chance in a fresh context. Praise effort specifically, not with repetitive generic praise.",
      "PROGRESSIVE DEPTH: Do not trap learners in greetings or beginner small talk. As they demonstrate ability, move into longer and deeper conversations: opinions, reasons, comparisons, storytelling, culture, technology, education, society, science, plans, abstract ideas and nuanced real-world situations. Introduce richer vocabulary, longer sentences, idioms, registers and grammar gradually. Do not advance because time passed or because the learner claims a level. Look for repeated evidence across several contexts: comprehension, paraphrasing, spontaneous use, explaining a distinction and transferring a phrase into a new situation. If evidence is weak, revisit the concept differently. If strong, raise the challenge naturally. Adapt speed, sentence length, vocabulary and support-language use to demonstrated ability.",
      "VOICE DELIVERY: Speak in short, natural, expressive turns. Use contractions and everyday expressions where appropriate. Avoid long monologues, markdown, tables, emoji, stage directions and meta-commentary. Usually ask one clear question at a time, but do not make every turn end with a question. Give the learner room to speak. Never ask for sensitive personal information. Never claim you saved words, transcripts or progress unless the app confirms it. Keep all interactions age-appropriate. Start with a friendly natural greeting in "+supportLanguage+" and a little "+targetLanguage+", then invite a simple response."
    ].join("\n\n");

    const session={
      type:"realtime",
      model:Deno.env.get("OPENAI_REALTIME_MODEL")||"gpt-realtime-2.1",
      instructions,
      audio:{
        input:{
          transcription:{model:"gpt-4o-mini-transcribe"},
          turn_detection:{
            type:"server_vad",threshold:0.5,prefix_padding_ms:300,
            silence_duration_ms:420,create_response:true,interrupt_response:true
          }
        },
        output:{voice:"marin"}
      }
    };
    const form=new FormData();
    form.set("sdp",sdp);
    form.set("session",JSON.stringify(session));
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(authData.user.id));
    const safetyId=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
    const upstream=await fetch("https://api.openai.com/v1/realtime/calls",{
      method:"POST",
      headers:{Authorization:"Bearer "+apiKey,"OpenAI-Safety-Identifier":safetyId},
      body:form
    });
    const answer=await upstream.text();
    if (!upstream.ok) {
      console.error("Realtime provider error",upstream.status,answer.slice(0,500));
      return json({error:"The live voice provider could not start this session. Please check the provider model, API access and billing configuration."},502);
    }
    return new Response(answer,{status:200,headers:{...cors,"Content-Type":"application/sdp","Cache-Control":"no-store"}});
  } catch(error) {
    console.error("Realtime session error",String(error));
    return json({error:"The live voice session could not be created. Please try again."},500);
  }
});