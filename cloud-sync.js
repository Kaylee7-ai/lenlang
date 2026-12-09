import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
const $=id=>document.getElementById(id);
const languages=[["es","Spanish"],["fr","French"],["de","German"],["it","Italian"],["pt","Portuguese"],["ja","Japanese"],["ko","Korean"],["zh","Mandarin Chinese"],["en","English"],["ar","Arabic"],["hi","Hindi"],["sw","Swahili"],["tw","Twi"],["ee","Ewe"],["gaa","Ga"],["ha","Hausa"],["yo","Yoruba"]];
const locale=c=>({es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT",pt:"pt-PT",ja:"ja-JP",ko:"ko-KR",zh:"zh-CN",en:"en-US",ar:"ar-SA",hi:"hi-IN",sw:"sw-KE",tw:"en-GH",ee:"en-GH",gaa:"en-GH",ha:"ha-NG",yo:"yo-NG"}[c]||"en-US");
const code=v=>v?.split("-")[0]||"es";let client,user,profile,ready=false,busy=false,cloudWords=new Set();
function onboarding(){
 if($("onboardingLayer"))return;
 const x=document.createElement("div");x.id="onboardingLayer";x.style.cssText="position:fixed;inset:0;z-index:40;background:#050713df;backdrop-filter:blur(14px);display:none;place-items:center;padding:18px";
 x.innerHTML=`<section style="width:min(620px,100%);max-height:90vh;overflow:auto;padding:26px;border:1px solid #ffffff22;border-radius:20px;background:linear-gradient(145deg,#191a34,#101626)"><p style="font-size:10px;letter-spacing:2px;color:#a998ff;font-weight:800">LET'S MAKE THIS YOURS</p><h2 style="margin:8px 0;font-size:28px">Build your learning profile.</h2><p style="color:#a5adc5;font-size:13px;line-height:1.6">Choose your language, level and learning style. Your companion will adapt to you.</p><form id="onboardingForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:13px">
 <label>Display name<input name="display_name" maxlength="60" required></label>
 <label>Language to learn<select name="target_language">${languages.map(([v,n])=>`<option value="${v}">${n}</option>`).join("")}</select></label>
 <label>Explanation language<select name="explanation_language">${languages.map(([v,n])=>`<option value="${v}" ${v==="en"?"selected":""}>${n}</option>`).join("")}</select></label>
 <label>Current level<select name="proficiency"><option value="complete_beginner">Complete beginner</option><option value="beginner">Beginner</option><option value="elementary">Elementary</option><option value="intermediate">Intermediate</option><option value="upper_intermediate">Upper intermediate</option><option value="advanced">Advanced</option></select></label>
 <label>Main goal<select name="learning_goal"><option value="everyday_conversation">Everyday conversation</option><option value="travel">Travel</option><option value="education">Education</option><option value="work">Work</option><option value="social_conversations">Making friends</option><option value="interviews">Interviews</option><option value="pronunciation">Pronunciation</option><option value="general_fluency">General fluency</option></select></label>
 <label>Companion personality<select name="personality"><option value="friendly">Warm and friendly</option><option value="funny">Playful and humorous</option><option value="curious">Curious and engaging</option><option value="coach">Confident coach</option></select></label>
 <label>Correction style<select name="correction_mode"><option value="gentle">Gentle, after I finish</option><option value="important_during">Important corrections during practice</option><option value="after_session">Corrections after the session</option></select></label>
 <label>Daily goal<select name="daily_goal_minutes"><option value="5">5 minutes</option><option value="10" selected>10 minutes</option><option value="15">15 minutes</option><option value="20">20 minutes</option><option value="30">30 minutes</option></select></label>
 <div style="grid-column:1/-1"><button class="primary" type="submit">Save my learning profile ↗</button> <span id="onboardingStatus" role="status"></span></div></form></section>`;
 document.body.append(x);
 $("onboardingForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,p=Object.fromEntries(new FormData(f).entries());p.user_id=user.id;p.daily_goal_minutes=+p.daily_goal_minutes;p.onboarding_completed=true;$("onboardingStatus").textContent="Saving…";const r=await client.from("profiles").upsert(p,{onConflict:"user_id"}).select().single();if(r.error){$("onboardingStatus").textContent=r.error.message;return}profile=r.data;window.lenlangProfile=profile;x.style.display="none";applyProfile()});
}
function applyProfile(){if(!profile)return;window.lenlangProfile=profile;const s=$("language"),loc=locale(profile.target_language);if(s&&[...s.options].some(o=>o.value===loc))s.value=loc;if($("level"))$("level").value=({complete_beginner:"Beginner",beginner:"Beginner",elementary:"Elementary",intermediate:"Intermediate",upper_intermediate:"Upper intermediate",advanced:"Advanced"})[profile.proficiency]||"Beginner";const p=document.querySelector("header .privacy");if(p)p.textContent="● Cloud-synced learning";const d=document.querySelector("#profile .lead");if(d)d.textContent="Your learning profile and progress sync to your account."}
async function hydrate(){
 const local=window.lenlangLocalData?.()||{words:[],history:[]};
 let [wr,sr]=await Promise.all([client.from("vocabulary_entries").select("*").eq("user_id",user.id),client.from("conversation_sessions").select("*").eq("user_id",user.id).eq("status","completed").order("ended_at",{ascending:false}).limit(100)]);
 if(wr.error)throw wr.error;if(sr.error)throw sr.error;
 const rw=wr.data||[],rs=sr.data||[];cloudWords=new Set(rw.map(x=>x.id));
 let words=rw.map(w=>({id:w.id,word:w.phrase,meaning:w.meaning,language:languages.find(l=>l[0]===w.target_language)?.[1]||w.target_language,review_status:w.review_status}));
 const wk=new Set(words.map(w=>(w.word+"|"+w.meaning).toLowerCase()));for(const w of local.words||[])if(!wk.has((w.word+"|"+w.meaning).toLowerCase()))words.push({...w,id:crypto.randomUUID()});
 let history=rs.map(s=>({id:s.id,date:s.ended_at||s.started_at,minutes:Math.max(1,Math.round((s.duration_seconds||0)/60)),duration_seconds:s.duration_seconds,language:languages.find(l=>l[0]===s.target_language)?.[1]||s.target_language,topic:s.topic||"Conversation"}));
 const hk=new Set(history.map(h=>h.date+"|"+h.topic));for(const h of local.history||[])if(!hk.has(h.date+"|"+h.topic))history.push({...h,id:crypto.randomUUID()});history.sort((a,b)=>new Date(b.date)-new Date(a.date));
 const merged={words,history:history.slice(0,100),sessions:history.length,minutes:Math.round(history.reduce((n,h)=>n+(h.duration_seconds||h.minutes*60||0),0)/60)};
 window.lenlangReplaceData(merged);ready=true;await sync();
}
async function sync(){
 if(!ready||busy||!user)return;busy=true;
 try{
  const d=window.lenlangLocalData?.()||{};
  const ws=(d.words||[]).map(w=>{if(!/^[0-9a-f-]{36}$/i.test(w.id))w.id=crypto.randomUUID();return{id:w.id,user_id:user.id,target_language:code(w.language)||profile?.target_language||"es",phrase:w.word,meaning:w.meaning,review_status:w.review_status||"new"}});
  if(ws.length){const r=await client.from("vocabulary_entries").upsert(ws,{onConflict:"id"});if(r.error)throw r.error}
  const keep=new Set(ws.map(w=>w.id)),gone=[...cloudWords].filter(id=>!keep.has(id));if(gone.length){const r=await client.from("vocabulary_entries").delete().eq("user_id",user.id).in("id",gone);if(r.error)throw r.error}cloudWords=keep;
  const ss=(d.history||[]).map(h=>{if(!/^[0-9a-f-]{36}$/i.test(h.id))h.id=crypto.randomUUID();const duration=Number(h.duration_seconds)||Math.max(60,Number(h.minutes||1)*60),end=h.date||new Date().toISOString();return{id:h.id,user_id:user.id,target_language:code(h.language)||profile?.target_language||"es",proficiency:profile?.proficiency||"beginner",topic:h.topic||"Conversation",personality:profile?.personality||"friendly",correction_mode:profile?.correction_mode||"gentle",status:"completed",started_at:new Date(new Date(end).getTime()-duration*1000).toISOString(),ended_at:end,duration_seconds:duration,transcript_consent:false,transcript:null}});
  if(ss.length){const r=await client.from("conversation_sessions").upsert(ss,{onConflict:"id"});if(r.error)throw r.error}
  localStorage.setItem("lenlang_local_v1",JSON.stringify(d));
 }catch(e){console.error("Cloud sync:",e);const p=document.querySelector("header .privacy");if(p)p.textContent="● Sync issue — local changes retained"}finally{busy=false}
}
let debounce;window.addEventListener("lenlang:data-changed",()=>{if(!ready)return;clearTimeout(debounce);debounce=setTimeout(sync,700)});
window.addEventListener("lenlang:auth",async e=>{user=e.detail?.user||null;if(!user){ready=false;profile=null;window.lenlangProfile=null;return}client=window.lenlangClient;if(!client)return;ready=false;try{let r=await client.from("profiles").select("*").eq("user_id",user.id).maybeSingle();if(r.error)throw r.error;if(!r.data){r=await client.from("profiles").insert({user_id:user.id,display_name:user.user_metadata?.display_name||"Learner"}).select().single();if(r.error)throw r.error;profile=r.data}else profile=r.data;applyProfile();if(!profile.onboarding_completed){onboarding();const f=$("onboardingForm");for(const [k,v] of Object.entries(profile))if(f.elements[k])f.elements[k].value=String(v);f.elements.display_name.value=profile.display_name||user.user_metadata?.display_name||"";$("onboardingLayer").style.display="grid"}await hydrate()}catch(err){console.error("Profile/cloud load:",err);const p=document.querySelector("header .privacy");if(p)p.textContent="● Account sync unavailable"}});
if(window.lenlangClient){const r=await window.lenlangClient.auth.getUser();if(r.data?.user)window.dispatchEvent(new CustomEvent("lenlang:auth",{detail:{user:r.data.user}}))}
