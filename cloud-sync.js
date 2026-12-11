import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
const $=id=>document.getElementById(id);
const languages=[["en","English"],["fr","French"],["es","Spanish"],["pt","Portuguese"],["de","German"],["it","Italian"],["nl","Dutch"],["sv","Swedish"],["pl","Polish"],["uk","Ukrainian"],["ru","Russian"],["el","Greek"],["tr","Turkish"],["ar","Arabic"],["he","Hebrew"],["fa","Persian"],["hi","Hindi"],["bn","Bengali"],["ur","Urdu"],["pa","Punjabi"],["ta","Tamil"],["te","Telugu"],["mr","Marathi"],["zh","Mandarin Chinese"],["ja","Japanese"],["ko","Korean"],["th","Thai"],["vi","Vietnamese"],["id","Indonesian"],["ms","Malay"],["tl","Filipino"],["sw","Swahili"],["am","Amharic"],["ha","Hausa"],["yo","Yoruba"],["ig","Igbo"],["ff","Fula"],["wo","Wolof"],["zu","Zulu"],["af","Afrikaans"],["so","Somali"],["tw","Twi"],["gaa","Ga"],["ee","Ewe"],["ne","Nepali"],["km","Khmer"],["my","Burmese"]];
const locale=c=>({"en":"en-US","fr":"fr-FR","es":"es-ES","de":"de-DE","it":"it-IT","pt":"pt-PT","zh":"zh-CN","ja":"ja-JP","ko":"ko-KR","ar":"ar-SA","hi":"hi-IN","sw":"sw-KE","tw":"tw-GH","gaa":"gaa-GH","ee":"ee-GH","ha":"ha-NG","yo":"yo-NG"}[c]||c||"en-US");
const code=v=>({"English":"en","French":"fr","Spanish":"es","Portuguese":"pt","German":"de","Italian":"it","Dutch":"nl","Swedish":"sv","Polish":"pl","Ukrainian":"uk","Russian":"ru","Greek":"el","Turkish":"tr","Arabic":"ar","Hebrew":"he","Persian":"fa","Hindi":"hi","Bengali":"bn","Urdu":"ur","Punjabi":"pa","Tamil":"ta","Telugu":"te","Marathi":"mr","Mandarin Chinese":"zh","Japanese":"ja","Korean":"ko","Thai":"th","Vietnamese":"vi","Indonesian":"id","Malay":"ms","Filipino":"tl","Swahili":"sw","Amharic":"am","Hausa":"ha","Yoruba":"yo","Igbo":"ig","Fula":"ff","Wolof":"wo","Zulu":"zu","Afrikaans":"af","Somali":"so","Twi":"tw","Ga":"gaa","Ewe":"ee","Nepali":"ne","Khmer":"km","Burmese":"my"}[v]||v?.split("-")[0]||"en");let client,user,profile,ready=false,busy=false,cloudWords=new Set(),lastUserId=null;
function onboarding(){
 if($("onboardingLayer"))return;
 const x=document.createElement("div");x.id="onboardingLayer";x.style.cssText="position:fixed;inset:0;z-index:40;background:#050713df;backdrop-filter:blur(14px);display:none;place-items:center;padding:18px";
 const langOptions=languages.map(([v,n])=>'<option value="'+v+'">'+n+(["sw","tw","gaa","ee","ha","yo"].includes(v)?" (beta)":"")+'</option>').join("");
 const date=new Date();date.setMonth(date.getMonth()+3);const defaultDate=date.toISOString().slice(0,10);
 x.innerHTML='<section style="width:min(680px,100%);max-height:90vh;overflow:auto;padding:26px;border:1px solid #ffffff22;border-radius:20px;background:linear-gradient(145deg,#191a34,#101626)"><p style="font-size:10px;letter-spacing:2px;color:#a998ff;font-weight:800">MAKE THIS YOURS</p><h2 style="margin:8px 0;font-size:28px">Build your learning profile.</h2><p style="color:#a5adc5;font-size:13px;line-height:1.6">Choose your language, level, speaking comfort and tutor settings. Your choices are saved to your private profile.</p><form id="onboardingForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:13px">'+
 '<label>Display name<input name="display_name" maxlength="60" required></label>'+
 '<label>Language to learn<select name="target_language">'+langOptions+'</select></label>'+
 '<label>Explanation language<select name="explanation_language">'+langOptions.replace('value="en"','value="en" selected')+'</select></label>'+
 '<label>Current level<select name="proficiency"><option value="complete_beginner">Complete beginner</option><option value="beginner">Beginner</option><option value="elementary">Elementary</option><option value="intermediate">Intermediate</option><option value="upper_intermediate">Upper intermediate</option><option value="advanced">Advanced</option></select></label>'+
 '<label>Main goal<select name="learning_goal"><option value="everyday_conversation">Everyday conversation</option><option value="travel">Travel</option><option value="education">Education</option><option value="work">Work</option><option value="social_conversations">Social conversations</option><option value="interviews">Interviews</option><option value="pronunciation">Pronunciation</option><option value="general_fluency">General fluency</option></select></label>'+
 '<label>Speaking comfort<select name="speaking_comfort"><option value="listen_first">I prefer to listen first</option><option value="quiet_practice">I want to practise quietly</option><option value="private_practice">I prefer private practice</option><option value="guided_chat">I want guided conversation</option><option value="comfortable" selected>I am comfortable speaking</option></select></label>'+
 '<label>Companion personality<select name="personality"><option value="friendly">Warm and friendly</option><option value="funny">Playful and humorous</option><option value="curious">Curious and engaging</option><option value="coach">Confident coach</option></select></label>'+
 '<label>Correction style<select name="correction_mode"><option value="gentle">Gentle, after I finish</option><option value="important_during">Important corrections during practice</option><option value="after_session">Corrections after the session</option></select></label>'+
 '<label>Explanation detail<select name="explanation_level"><option value="very_simple">Very simple</option><option value="simple" selected>Simple</option><option value="standard">Standard</option><option value="detailed">Detailed</option><option value="expert">Expert</option></select></label>'+
 '<label>Voice volume<select name="voice_volume" id="onboardingVolume"><option value="quiet">Quiet</option><option value="normal" selected>Normal</option><option value="loud">Loud</option><option value="extra_loud">Extra loud</option></select><input id="onboardingVolumeSlider" type="range" min="0.45" max="1" step="0.05" value="0.7" aria-label="Tutor voice volume slider"></label>'+
 '<label>Tutor speech speed<select name="voice_speed"><option value="slow">Slow</option><option value="normal" selected>Normal</option><option value="natural">Natural</option></select></label>'+
 '<label>Tutor name<input name="tutor_name" maxlength="32" value="Len" required></label>'+
 '<label>Tutor voice<select name="tutor_voice" id="onboardingVoice"><option value="">Browser default voice</option></select></label>'+
 '<label>Daily speaking goal<select name="daily_goal_minutes"><option value="5">5 minutes</option><option value="10" selected>10 minutes</option><option value="15">15 minutes</option><option value="20">20 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option></select></label>'+
 '<label>Target date<input name="goal_target_date" type="date" min="'+new Date().toISOString().slice(0,10)+'" value="'+defaultDate+'" required></label>'+
 '<div style="grid-column:1/-1;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="secondary" type="button" id="testTutorVoice">Test the voice</button><small style="color:#a5adc5">Extra loud may be uncomfortable at high device volume. Keep your device volume at a safe level.</small></div>'+
 '<div style="grid-column:1/-1"><button class="primary" type="submit">Save my learning profile ↗</button> <span id="onboardingStatus" role="status"></span></div></form></section>';
 document.body.append(x);
 const onboardingForm=$("onboardingForm");
 const balanceLabel=document.createElement("label");balanceLabel.style.gridColumn="1/-1";balanceLabel.innerHTML='Language balance <input name="target_language_percent" type="range" min="10" max="90" step="5" value="25"><small class="balance-help" style="display:block;color:#a5adc5">25% learning language · 75% explanation language</small>';
 const balanceInput=balanceLabel.querySelector("input"),balanceHelp=balanceLabel.querySelector(".balance-help");
 balanceInput.addEventListener("input",()=>balanceHelp.textContent=balanceInput.value+"% learning language · "+(100-Number(balanceInput.value))+"% explanation language");
 onboardingForm.elements.explanation_language.closest("label").after(balanceLabel);
 const voiceSelect=$("onboardingVoice");
 function fillVoices(){if(!voiceSelect)return;const chosen=voiceSelect.value;const voices=window.speechSynthesis?.getVoices?.()||[];voiceSelect.innerHTML='<option value="">Browser default voice</option>'+voices.map(v=>'<option value="'+v.voiceURI.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+v.name.replace(/&/g,"&amp;").replace(/</g,"&lt;")+' ('+v.lang+')</option>').join("");voiceSelect.value=chosen}
 fillVoices();if(window.speechSynthesis)window.speechSynthesis.onvoiceschanged=fillVoices;
 const vol=$("onboardingVolume"),volSlider=$("onboardingVolumeSlider");
 const volumeLevels={quiet:.45,normal:.7,loud:.9,extra_loud:1};
 volSlider.addEventListener("input",()=>{const n=Number(volSlider.value);vol.value=Object.keys(volumeLevels).reduce((a,b)=>Math.abs(volumeLevels[b]-n)<Math.abs(volumeLevels[a]-n)?b:a,"normal")});
 vol.addEventListener("change",()=>{volSlider.value=volumeLevels[vol.value]});

 $("testTutorVoice").addEventListener("click",()=>{if(!window.speechSynthesis){$("onboardingStatus").textContent="Voice preview is not supported in this browser.";return}const utterance=new SpeechSynthesisUtterance("Hello! I'm your AI language companion. Let's practise at a pace that feels comfortable.");const voice=(speechSynthesis.getVoices()||[]).find(v=>v.voiceURI===voiceSelect.value);if(voice)utterance.voice=voice;const volumeLevels={quiet:.45,normal:.7,loud:.9,extra_loud:1};utterance.volume=volumeLevels[vol.value]??.7;const speed=form.elements.voice_speed.value;utterance.rate=speed==="slow"?.72:speed==="natural"?1:.88;speechSynthesis.cancel();speechSynthesis.speak(utterance)});
 $("onboardingForm").addEventListener("submit",async e=>{
  e.preventDefault();const form=e.currentTarget,p=Object.fromEntries(new FormData(form).entries());p.user_id=user.id;p.daily_goal_minutes=+p.daily_goal_minutes;p.target_language_percent=Number(p.target_language_percent||25);p.onboarding_completed=true;
  $("onboardingStatus").textContent="Saving your profile…";const button=form.querySelector('button[type="submit"]');button.disabled=true;
  try{
   const saved=await client.from("profiles").upsert(p,{onConflict:"user_id"}).select().single();if(saved.error)throw saved.error;profile=saved.data;window.lenlangProfile=profile;
   const lp=await client.from("language_preferences").upsert({user_id:user.id,language_code:p.target_language,proficiency:p.proficiency,is_primary:true},{onConflict:"user_id,language_code"});if(lp.error)throw lp.error;
   const existing=await client.from("learning_goals").select("id").eq("user_id",user.id).eq("status","active").order("created_at",{ascending:false}).limit(1).maybeSingle();if(existing.error)throw existing.error;
   const title=form.elements.learning_goal.selectedOptions[0]?.textContent||"Improve my language skills";
   let goalId=existing.data?.id;
   if(goalId){const upd=await client.from("learning_goals").update({title,target_date:p.goal_target_date,daily_goal_minutes:p.daily_goal_minutes}).eq("id",goalId).eq("user_id",user.id);if(upd.error)throw upd.error;const del=await client.from("goal_milestones").delete().eq("goal_id",goalId).eq("user_id",user.id);if(del.error)throw del.error}
   else{const created=await client.from("learning_goals").insert({user_id:user.id,title,target_date:p.goal_target_date,daily_goal_minutes:p.daily_goal_minutes}).select("id").single();if(created.error)throw created.error;goalId=created.data.id}
   const start=new Date();const end=new Date(p.goal_target_date+"T12:00:00");const span=Math.max(1,end-start);const milestones=[["Get started",.1],["Build a steady routine",.35],["Hold a longer conversation",.65],["Review and celebrate progress",1]].map(([name,ratio])=>({user_id:user.id,goal_id:goalId,title:name,due_date:new Date(start.getTime()+span*ratio).toISOString().slice(0,10)}));
   const ms=await client.from("goal_milestones").insert(milestones);if(ms.error)throw ms.error;
   $("onboardingStatus").textContent="Your profile and goal are saved.";x.style.display="none";applyProfile();
  }catch(error){$("onboardingStatus").textContent=error.message||"Hmm, that didn't work. Let's try again.";button.disabled=false}
 });
}function applyProfile(){
 if(!profile)return;window.lenlangProfile=profile;
 const s=$("language"),loc=locale(profile.target_language);if(s&&[...s.options].some(o=>o.value===loc))s.value=loc;
 if($("level"))$("level").value=({complete_beginner:"Beginner",beginner:"Beginner",elementary:"Elementary",intermediate:"Intermediate",upper_intermediate:"Upper intermediate",advanced:"Advanced"})[profile.proficiency]||"Beginner";
 if($("voiceVolume"))$("voiceVolume").value=profile.voice_volume||"normal";
 if($("voiceSpeed"))$("voiceSpeed").value=profile.voice_speed||"normal";
 const volumeLevels={quiet:.45,normal:.7,loud:.9,extra_loud:1};if($("voiceVolumeSlider"))$("voiceVolumeSlider").value=volumeLevels[profile.voice_volume||"normal"];if($("settingsVolumeSlider"))$("settingsVolumeSlider").value=volumeLevels[profile.voice_volume||"normal"];
 if($("correction"))$("correction").value=profile.correction_mode||"gentle";
 const balance=Number(profile.target_language_percent??25);const settingsBalance=$("settingsForm")?.elements.target_language_percent;if(settingsBalance)settingsBalance.value=balance;const onboardingBalance=$("onboardingForm")?.elements.target_language_percent;if(onboardingBalance){onboardingBalance.value=balance;onboardingBalance.dispatchEvent(new Event("input"))}
 const form=$("settingsForm");
 if(form){for(const [k,v] of Object.entries(profile)){const el=form.elements[k];if(el&&el.type!=="checkbox")el.value=v??"";if(el&&el.type==="checkbox")el.checked=Boolean(v)}}
 const p=document.querySelector("header .privacy");if(p)p.textContent="● Cloud-synced learning";
 const d=document.querySelector("#profile .lead");if(d)d.textContent="Your learning profile and progress sync to your account.";
 loadGoals().catch(e=>console.warn("Goal timeline unavailable:",e));
 window.dispatchEvent(new CustomEvent("lenlang:profile-ready",{detail:profile}));
}
async function loadGoals(){
 const box=$("goalTimeline");if(!box||!user||!client)return;
 const g=await client.from("learning_goals").select("*").eq("user_id",user.id).eq("status","active").order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(g.error)throw g.error;if(!g.data){box.textContent="No active goal yet. Complete onboarding to create one.";if($("dashboardGoal"))$("dashboardGoal").textContent="Set a learning goal";if($("dashboardGoalDate"))$("dashboardGoalDate").textContent="Complete onboarding to choose a target date.";return}if($("dashboardGoal"))$("dashboardGoal").textContent=g.data.title;if($("dashboardGoalDate"))$("dashboardGoalDate").textContent="Target date: "+new Date(g.data.target_date+"T12:00:00").toLocaleDateString();
 const m=await client.from("goal_milestones").select("*").eq("user_id",user.id).eq("goal_id",g.data.id).order("due_date");
 if(m.error)throw m.error;box.replaceChildren();
 const heading=document.createElement("p");heading.textContent=g.data.title+" · Target "+new Date(g.data.target_date+"T12:00:00").toLocaleDateString();box.append(heading);
 for(const item of m.data||[]){const row=document.createElement("div");row.className="milestone-row";const label=document.createElement("span");label.textContent=item.title;const date=document.createElement("small");date.textContent=new Date(item.due_date+"T12:00:00").toLocaleDateString();const status=document.createElement("small");status.textContent=item.status==="completed"?"Completed":"Planned";row.append(label,date,status);box.append(row)}
}
const settings=$("settingsForm");
if(settings&&!settings.elements.target_language_percent){const label=document.createElement("label");label.style.gridColumn="1/-1";label.innerHTML='Conversation balance <input name="target_language_percent" type="range" min="10" max="90" step="5" value="25"><small class="balance-help" style="display:block;color:#a5adc5">25% learning language · 75% explanation language</small>';const input=label.querySelector("input"),help=label.querySelector(".balance-help");input.addEventListener("input",()=>help.textContent=input.value+"% learning language · "+(100-Number(input.value))+"% explanation language");const level=settings.querySelector('[name="proficiency"]')?.closest("label");if(level)level.before(label);else settings.prepend(label)}
$("settingsVolumeSlider")?.addEventListener("input",e=>{const n=Number(e.target.value),levels={quiet:.45,normal:.7,loud:.9,extra_loud:1};settings.elements.voice_volume.value=Object.keys(levels).reduce((a,b)=>Math.abs(levels[b]-n)<Math.abs(levels[a]-n)?b:a,"normal")});
settings?.addEventListener("submit",async e=>{
 e.preventDefault();if(!user||!client){$("settingsStatus").textContent="Sign in to save your preferences.";return}
 const f=e.currentTarget,p=Object.fromEntries(new FormData(f).entries());
 p.user_id=user.id;p.target_language_percent=Number(p.target_language_percent||25);p.memory_enabled=f.elements.memory_enabled.checked;p.transcript_consent_default=f.elements.transcript_consent_default.checked;
 $("settingsStatus").textContent="Saving…";const button=f.querySelector('button[type="submit"]');button.disabled=true;
 try{
  const r=await client.from("profiles").upsert(p,{onConflict:"user_id"}).select().single();if(r.error)throw r.error;profile=r.data;window.lenlangProfile=profile;
  const clear=await client.from("language_preferences").update({is_primary:false}).eq("user_id",user.id);if(clear.error)throw clear.error;
  const lp=await client.from("language_preferences").upsert({user_id:user.id,language_code:p.target_language,proficiency:p.proficiency,is_primary:true},{onConflict:"user_id,language_code"});if(lp.error)throw lp.error;
  applyProfile();$("settingsStatus").textContent="Preferences saved.";
 }catch(error){$("settingsStatus").textContent=error.message||"Hmm, that didn't work. Let's try again."}
 finally{button.disabled=false}
});
async function hydrate(){
 const local=window.lenlangLocalData?.()||{words:[],history:[]};
 let [wr,sr]=await Promise.all([client.from("vocabulary_entries").select("*").eq("user_id",user.id),client.from("conversation_sessions").select("*").eq("user_id",user.id).eq("status","completed").order("ended_at",{ascending:false}).limit(100)]);
 if(wr.error)throw wr.error;if(sr.error)throw sr.error;
 const rw=wr.data||[],rs=sr.data||[];cloudWords=new Set(rw.map(x=>x.id));
 let words=rw.map(w=>({id:w.id,word:w.phrase,meaning:w.meaning,example_sentence:w.example_sentence,pronunciation:w.pronunciation,learned_at:w.learned_at,language:languages.find(l=>l[0]===w.target_language)?.[1]||w.target_language,review_status:w.review_status}));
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
  const ws=(d.words||[]).map(w=>{if(!/^[0-9a-f-]{36}$/i.test(w.id))w.id=crypto.randomUUID();return{id:w.id,user_id:user.id,target_language:code(w.language)||profile?.target_language||"es",phrase:w.word,meaning:w.meaning,example_sentence:w.example_sentence||null,pronunciation:w.pronunciation||null,review_status:w.review_status||"new",learned_at:w.learned_at||new Date().toISOString()}});
  if(ws.length){const r=await client.from("vocabulary_entries").upsert(ws,{onConflict:"id"});if(r.error)throw r.error}
  const keep=new Set(ws.map(w=>w.id)),gone=[...cloudWords].filter(id=>!keep.has(id));if(gone.length){const r=await client.from("vocabulary_entries").delete().eq("user_id",user.id).in("id",gone);if(r.error)throw r.error}cloudWords=keep;
  const ss=(d.history||[]).map(h=>{if(!/^[0-9a-f-]{36}$/i.test(h.id))h.id=crypto.randomUUID();const duration=Number(h.duration_seconds)||Math.max(60,Number(h.minutes||1)*60),end=h.date||new Date().toISOString();return{id:h.id,user_id:user.id,target_language:code(h.language)||profile?.target_language||"es",proficiency:profile?.proficiency||"beginner",topic:h.topic||"Conversation",personality:profile?.personality||"friendly",correction_mode:profile?.correction_mode||"gentle",status:"completed",started_at:new Date(new Date(end).getTime()-duration*1000).toISOString(),ended_at:end,duration_seconds:duration,transcript_consent:false,transcript:null}});
  if(ss.length){const r=await client.from("conversation_sessions").upsert(ss,{onConflict:"id"});if(r.error)throw r.error}
  localStorage.setItem("lenlang_local_v1",JSON.stringify(d));
 }catch(e){console.error("Cloud sync:",e);const p=document.querySelector("header .privacy");if(p)p.textContent="● Sync issue — local changes retained"}finally{busy=false}
}
let debounce;window.addEventListener("lenlang:data-changed",()=>{if(!ready)return;clearTimeout(debounce);debounce=setTimeout(sync,700)});
window.addEventListener("lenlang:auth",async e=>{user=e.detail?.user||null;if(!user){if(lastUserId){window.lenlangReplaceData?.({minutes:0,sessions:0,words:[],history:[]});lastUserId=null}ready=false;profile=null;window.lenlangProfile=null;return}if(lastUserId&&lastUserId!==user.id){window.lenlangReplaceData?.({minutes:0,sessions:0,words:[],history:[]})}lastUserId=user.id;client=window.lenlangClient;if(!client)return;ready=false;try{let r=await client.from("profiles").select("*").eq("user_id",user.id).maybeSingle();if(r.error)throw r.error;if(!r.data){r=await client.from("profiles").insert({user_id:user.id,display_name:user.user_metadata?.display_name||"Learner"}).select().single();if(r.error)throw r.error;profile=r.data}else profile=r.data;applyProfile();if(!profile.onboarding_completed){onboarding();const f=$("onboardingForm");for(const [k,v] of Object.entries(profile))if(f.elements[k])f.elements[k].value=String(v);try{const setup=JSON.parse(localStorage.getItem("lenlang_first_setup_v1")||"null");if(setup){for(const key of ["target_language","explanation_language","learning_goal","daily_goal_minutes"])if(setup[key]!==undefined&&f.elements[key])f.elements[key].value=String(setup[key]);if(setup.proficiency&&f.elements.proficiency)f.elements.proficiency.value=setup.proficiency==="placement"?"complete_beginner":setup.proficiency}}catch(e){}f.elements.display_name.value=profile.display_name||user.user_metadata?.display_name||"";$("onboardingLayer").style.display="grid"}await hydrate()}catch(err){console.error("Profile/cloud load:",err);const p=document.querySelector("header .privacy");if(p)p.textContent="● Account sync unavailable"}});
if(window.lenlangClient){const r=await window.lenlangClient.auth.getUser();if(r.data?.user)window.dispatchEvent(new CustomEvent("lenlang:auth",{detail:{user:r.data.user}}))}
