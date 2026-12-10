(()=>{
const $=id=>document.getElementById(id);
const runtimeFallback=$("runtimeFallback");
function showRuntimeFallback(){if(runtimeFallback)runtimeFallback.hidden=false}
window.addEventListener("error",event=>{if(event instanceof ErrorEvent)showRuntimeFallback()});
window.addEventListener("unhandledrejection",showRuntimeFallback);
$("runtimeRetry")?.addEventListener("click",()=>window.location.reload());
const KEY="lenlang_local_v1",defaults={minutes:0,sessions:0,words:[],history:[]};
let data;try{data=Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){data={...defaults}}
let active=false,paused=false,recognizer=null,lang="es-ES",seconds=0,timer=null,lastText="",lastUtterance="",conversation=[],speechSupported=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
const names={"es-ES":"Spanish","fr-FR":"French","de-DE":"German","it-IT":"Italian","pt-PT":"Portuguese","ja-JP":"Japanese","ko-KR":"Korean","zh-CN":"Mandarin Chinese","en-US":"English","ar-SA":"Arabic","hi-IN":"Hindi","sw-KE":"Swahili","tw-GH":"Twi","gaa-GH":"Ga","ee-GH":"Ewe","ha-NG":"Hausa","yo-NG":"Yoruba"};
function save(){localStorage.setItem(KEY,JSON.stringify(data));stats();window.dispatchEvent(new CustomEvent("lenlang:data-changed",{detail:data}))}
window.lenlangLocalData=()=>data;
window.lenlangReplaceData=next=>{data=Object.assign({},defaults,next||{});localStorage.setItem(KEY,JSON.stringify(data));stats();renderWords();};
function notify(t){$("toast").textContent=t;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function page(p){document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id===p));document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x.dataset.page===p));if(p==="words")renderWords();if(p==="progress")history();window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.page)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.go)));
function stats(){
 $("minutes").textContent=data.minutes;$("wordCount").textContent=data.words.length;$("sessionCount").textContent=data.sessions;
 $("pMinutes").textContent=data.minutes;$("pWords").textContent=data.words.length;$("pSessions").textContent=data.sessions;
 const now=new Date(),dayStart=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime(),weekStart=dayStart-6*86400000;
 const duration=h=>Number(h.duration_seconds)||Number(h.minutes||0)*60;
 const today=Math.round(data.history.filter(h=>new Date(h.date).getTime()>=dayStart).reduce((n,h)=>n+duration(h),0)/60);
 const week=Math.round(data.history.filter(h=>new Date(h.date).getTime()>=weekStart).reduce((n,h)=>n+duration(h),0)/60);
 const target=Number(window.lenlangProfile?.daily_goal_minutes)||10;
 if($("dailyGoalMinutes"))$("dailyGoalMinutes").textContent=today;
 if($("dailyGoalTarget"))$("dailyGoalTarget").textContent=target;
 if($("weeklyMinutes"))$("weeklyMinutes").textContent=week;
 if($("dailyGoalBar"))$("dailyGoalBar").style.width=Math.min(100,Math.round(today/target*100))+"%";
 recent();history()
}
function recent(){let el=$("recent");if(!data.history.length){el.textContent="✧  Your completed practice sessions will appear here.";return}let h=data.history[0];el.textContent=h.language+" · "+h.topic+" · "+h.minutes+" min · "+new Date(h.date).toLocaleDateString()}
function history(){let el=$("history");if(!el)return;el.innerHTML="";if(!data.history.length){el.innerHTML='<div class="empty">No sessions yet. Your completed practice will appear here.</div>';return}data.history.forEach(h=>{let r=document.createElement("div");r.className="history-row";let a=document.createElement("b");a.textContent=h.language+" · "+h.topic;let b=document.createElement("span");b.textContent=h.minutes+" min · "+new Date(h.date).toLocaleDateString();r.append(a,b);el.append(r)})}
function message(who,text,note){let box=document.createElement("div");box.className="bubble "+who;let b=document.createElement("b");b.textContent=who==="user"?"YOU":"LENLANG TUTOR";let p=document.createElement("p");p.textContent=text;box.append(b,p);if(note){let s=document.createElement("small");s.textContent=note;box.append(s)}$("feed").append(box);$("feed").scrollTop=$("feed").scrollHeight}
function state(s){
 $("orb").classList.remove("listening","speaking","processing","error","paused");
 if(["listening","speaking","processing","error","paused"].includes(s))$("orb").classList.add(s);
 const labels={idle:"Ready when you are",connecting:"Connecting…",listening:"Listening…",user_speaking:"You're speaking…",processing:"Thinking of a helpful reply…",speaking:"AI companion is speaking…",interrupted:"Interrupted — your turn",paused:"Session paused",error:"Connection needs attention",ended:"Session ended",ready:"Ready when you are"};
 $("voiceState").textContent=labels[s]||labels.ready;
 const status=$("connectionStatus");if(status)status.textContent=({connecting:"Connecting",processing:"Working",listening:"Microphone active",speaking:"Tutor speaking",error:"Reconnecting needed",paused:"Paused",ended:"Session ended",ready:"Not connected"})[s]||"Connected";
}
function say(text){
 if(!("speechSynthesis"in window)){notify("Spoken replies are not supported by this browser.");return}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text),profile=window.lenlangProfile||{};
 u.lang=lang;
 const speed=$("voiceSpeed")?.value||profile.voice_speed||"normal";
 u.rate=speed==="slow"?.72:speed==="natural"?1:.88;
 const volume=$("voiceVolume")?.value||profile.voice_volume||"normal";
 u.volume=volume==="quiet"?.45:volume==="loud"?.9:volume==="extra_loud"?1:.7;
 const voices=speechSynthesis.getVoices()||[];
 const selected=profile.tutor_voice?voices.find(x=>x.voiceURI===profile.tutor_voice):null;
 const match=voices.find(x=>x.lang.toLowerCase().startsWith(lang.slice(0,2).toLowerCase()));
 if(selected)u.voice=selected;else if(match)u.voice=match;
 u.onstart=()=>state("speaking");
 u.onend=()=>{if(active&&!paused){state("listening");$("voiceHint").textContent="Your turn — speak when ready.";listen()}else state("ready")};
 speechSynthesis.speak(u)
}
async function requestTutor(payload){
 const client=window.lenlangClient,cfg=window.LENLANG_CONFIG||{};
 if(!client||!cfg.supabaseUrl||!cfg.supabasePublishableKey)throw new Error("Your secure tutor connection is not ready. Please sign in and check the app setup.");
 const {data:sessionData,error:sessionError}=await client.auth.getSession();
 if(sessionError||!sessionData?.session?.access_token)throw new Error("Your session has expired. Please sign in again.");
 let lastError;
 for(let attempt=0;attempt<3;attempt++){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch(cfg.supabaseUrl.replace(/\/$/,"")+"/functions/v1/language-tutor",{
    method:"POST",headers:{"Content-Type":"application/json","apikey":cfg.supabasePublishableKey,"Authorization":"Bearer "+sessionData.session.access_token},
    body:JSON.stringify(payload),signal:controller.signal
   });
   const result=await response.json().catch(()=>({error:"The tutor returned an unreadable response."}));
   if(!response.ok){const error=new Error(result.error||"The tutor could not respond.");error.status=response.status;error.retryable=(response.status===429||response.status>=500)&&!/not configured/i.test(result.error||"");throw error}
   return result;
  }catch(error){
   lastError=error;
   if(error.retryable===false||attempt===2)throw error;
   state("connecting");$("voiceHint").textContent="Reconnecting…";
   await new Promise(resolve=>setTimeout(resolve,500*(2**attempt)));
  }finally{clearTimeout(timeout)}
 }
 throw lastError||new Error("The tutor could not respond.");
}
async function handle(text,isRetry=false){
 const clean=String(text||"").trim();if(!clean)return;
 lastUtterance=clean;
 if(!isRetry){message("user",clean);conversation.push({role:"user",content:clean})}
 $("retryTutor").hidden=true;$("textFallback").hidden=true;
 state("connecting");
 try{
  const result=await requestTutor({
   message:clean,history:conversation.slice(-12),language:lang,languageName:names[lang],
   level:$("level").value,topic:$("topic").value,correctionMode:$("correction").value,
   profile:window.lenlangProfile||{}
  });
  if(!result?.reply)throw new Error(result?.error||"The AI tutor returned an empty response.");
  conversation.push({role:"assistant",content:result.reply});
  message("assistant",result.reply,result.correction||"");
  state("speaking");say(result.reply);
 }catch(error){
  const msg=error?.message||"The AI tutor could not respond. Check your connection and try again.";
  message("assistant","Hmm, I couldn't reach the tutor just now. Your message is still here. You can retry or continue by text.",msg);
  state("error");$("voiceHint").textContent=msg;$("retryTutor").hidden=false;$("textFallback").hidden=false;
 }
}
function listen(){if(!active||paused)return;if(!speechSupported){$("voiceHint").textContent="Speech recognition is not available in this browser. Try a supported Chrome browser.";return}if(!recognizer){let SR=window.SpeechRecognition||window.webkitSpeechRecognition;recognizer=new SR();recognizer.continuous=false;recognizer.interimResults=true;recognizer.maxAlternatives=1}
recognizer.lang=lang;recognizer.onstart=()=>{state("listening");$("voiceHint").textContent="Listening for your words…";$("interim").textContent=""};recognizer.onresult=e=>{let interim="",final="";for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)final+=e.results[i][0].transcript;else interim+=e.results[i][0].transcript}$("interim").textContent=final||interim;if(final.trim())lastText=final.trim()};recognizer.onerror=e=>{if(e.error==="not-allowed"||e.error==="service-not-allowed"){notify("Microphone permission was denied.");finish(false)}else if(e.error!=="no-speech"&&e.error!=="aborted")$("voiceHint").textContent="Speech input error: "+e.error};recognizer.onend=()=>{if(lastText&&active&&!paused){let t=lastText;lastText="";handle(t)}else if(active&&!paused){$("voiceHint").textContent="Didn't catch that. Try again.";setTimeout(()=>{if(active&&!paused)listen()},550)}};try{recognizer.start()}catch(e){}}
function start(){if(active)return;if(!window.lenlangCurrentUser){window.dispatchEvent(new CustomEvent("lenlang:require-auth"));notify("Create an account or sign in to begin an AI lesson.");return}lang=$("language").value;active=true;paused=false;seconds=0;conversation=[];$("roomTitle").textContent=names[lang]+" conversation";$("startBtn").disabled=true;$("startBtn").textContent="Session active";$("pauseBtn").disabled=false;$("endBtn").disabled=false;message("assistant","I’m ready when you are. Say hello, ask me about today’s lesson, or tell me what you would like to practise.");$("voiceHint").textContent="Microphone active only for this session.";timer=setInterval(()=>{if(active&&!paused)seconds++;const m=String(Math.floor(seconds/60)).padStart(2,"0"),s=String(seconds%60).padStart(2,"0");if($("sessionTimer"))$("sessionTimer").textContent=m+":"+s},1000);if($("sessionTimer"))$("sessionTimer").textContent="00:00";state("connecting");listen()}
function pause(){if(!active)return;paused=!paused;if(paused){try{recognizer&&recognizer.stop()}catch(e){}speechSynthesis.cancel();state("paused");$("voiceHint").textContent="Microphone paused.";$("pauseBtn").textContent="Resume"}else{$("pauseBtn").textContent="Pause";listen()}}
function finish(store){if(!active)return;active=false;paused=false;try{recognizer&&recognizer.abort()}catch(e){}speechSynthesis.cancel();clearInterval(timer);if(store){let mins=Math.max(1,Math.round(seconds/60));data.minutes+=mins;data.sessions++;data.history.unshift({id:crypto.randomUUID(),date:new Date().toISOString(),minutes:mins,language:names[lang],topic:$("topic").value,duration_seconds:seconds});data.history=data.history.slice(0,40);save();notify("Session saved. Well done!")}$("startBtn").disabled=false;$("startBtn").textContent="♩  Start session";$("pauseBtn").disabled=true;$("pauseBtn").textContent="Pause";$("endBtn").disabled=true;$("retryTutor").hidden=true;$("textFallback").hidden=true;state("ended");lastUtterance="";if($("sessionTimer"))$("sessionTimer").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");$("voiceHint").textContent="Session ended. Start another whenever you're ready."}
$("voiceVolume")?.addEventListener("change",async e=>{const profile=window.lenlangProfile;if(!profile)return;profile.voice_volume=e.target.value;window.lenlangProfile=profile;const client=window.lenlangClient;if(client)await client.from("profiles").update({voice_volume:e.target.value}).eq("user_id",window.lenlangCurrentUser.id)});
$("voiceSpeed")?.addEventListener("change",async e=>{const profile=window.lenlangProfile;if(!profile)return;profile.voice_speed=e.target.value;window.lenlangProfile=profile;const client=window.lenlangClient;if(client)await client.from("profiles").update({voice_speed:e.target.value}).eq("user_id",window.lenlangCurrentUser.id)});
$("voiceVolumeSlider")?.addEventListener("input",e=>{const n=Number(e.target.value),levels={quiet:.45,normal:.7,loud:.9,extra_loud:1};const select=$("voiceVolume");select.value=Object.keys(levels).reduce((a,b)=>Math.abs(levels[b]-n)<Math.abs(levels[a]-n)?b:a,"normal");select.dispatchEvent(new Event("change"))});
$("voiceVolume")?.addEventListener("change",e=>{const levels={quiet:.45,normal:.7,loud:.9,extra_loud:1};if($("voiceVolumeSlider"))$("voiceVolumeSlider").value=levels[e.target.value]});

$("retryTutor")?.addEventListener("click",()=>{if(lastUtterance)handle(lastUtterance,true)});
$("sendText")?.addEventListener("click",()=>{const input=$("textMessage"),value=input.value.trim();if(value){input.value="";handle(value)}});
$("textMessage")?.addEventListener("keydown",e=>{if(e.key==="Enter")$("sendText").click()});
$("startBtn").addEventListener("click",start);$("pauseBtn").addEventListener("click",pause);$("endBtn").addEventListener("click",()=>finish(true));$("language").addEventListener("change",()=>{if(!active)$("roomTitle").textContent=names[$("language").value]+" conversation space"});
function renderWords(q=""){
 const el=$("wordGrid"),languageFilter=$("wordLanguageFilter"),statusFilter=$("wordStatusFilter");el.replaceChildren();
 const languageNames=[...new Set(data.words.map(w=>w.language).filter(Boolean))].sort();
 if(languageFilter){const selected=languageFilter.value;languageFilter.innerHTML='<option value="">All languages</option>'+languageNames.map(v=>'<option value="'+String(v).replace(/"/g,"&quot;")+'">'+v+'</option>').join("");languageFilter.value=selected}
 const list=data.words.filter(w=>(w.word+" "+w.meaning+" "+(w.example_sentence||"")+" "+(w.pronunciation||"")+" "+w.language).toLowerCase().includes(q.toLowerCase()))
  .filter(w=>!languageFilter?.value||w.language===languageFilter.value)
  .filter(w=>!statusFilter?.value||(w.review_status||"new")===statusFilter.value);
 if(!list.length){const e=document.createElement("div");e.className="empty";e.textContent=data.words.length?"No matching words found.":"Your vocabulary list is empty. Add your first word to get started.";el.append(e);return}
 list.forEach(w=>{
  const card=document.createElement("article");card.className="word-card";
  const remove=document.createElement("button");remove.className="remove";remove.textContent="×";remove.setAttribute("aria-label","Remove "+w.word);remove.onclick=()=>{data.words=data.words.filter(x=>x.id!==w.id);save();renderWords($("searchWords").value)};
  const title=document.createElement("strong");title.textContent=w.word;
  const meaning=document.createElement("p");meaning.textContent=w.meaning;
  const langLabel=document.createElement("small");langLabel.textContent=w.language||"Language not set";
  card.append(remove,title,meaning,langLabel);
  if(w.pronunciation){const pronunciation=document.createElement("p");pronunciation.className="word-detail";pronunciation.textContent="Pronunciation: "+w.pronunciation;card.append(pronunciation)}
  if(w.example_sentence){const example=document.createElement("p");example.className="word-detail";example.textContent="Example: "+w.example_sentence;card.append(example)}
  const status=document.createElement("small");status.className="word-status";status.textContent=({new:"New",learning:"Learning",familiar:"Familiar"})[w.review_status||"new"]||"New";
  const familiar=document.createElement("button");familiar.className="secondary word-review";familiar.textContent=(w.review_status==="familiar"?"Mark for review":"Mark familiar");familiar.onclick=()=>{w.review_status=w.review_status==="familiar"?"learning":"familiar";save();renderWords($("searchWords").value)};
  card.append(status,familiar);el.append(card)
 })
}
$("searchWords").addEventListener("input",e=>renderWords(e.target.value));$("wordLanguageFilter")?.addEventListener("change",()=>renderWords($("searchWords").value));$("wordStatusFilter")?.addEventListener("change",()=>renderWords($("searchWords").value));$("addWord").onclick=()=>{$("modal").hidden=false;$("wordInput").focus()};$("closeModal").onclick=()=>$("modal").hidden=true;$("modal").onclick=e=>{if(e.target===$("modal"))$("modal").hidden=true};$("saveWord").onclick=()=>{let word=$("wordInput").value.trim(),meaning=$("meaningInput").value.trim(),language=$("wordLanguage").value.trim()||"Unspecified";if(!word||!meaning){notify("Please enter the word and its meaning.");return}data.words.unshift({id:crypto.randomUUID(),word,meaning,language});save();$("wordInput").value="";$("meaningInput").value="";$("wordLanguage").value="";$("modal").hidden=true;renderWords();notify("Word saved.")};
$("clearData").onclick=()=>{if(confirm("Permanently clear all AI companion words and session history saved in this browser?")){data={...defaults};save();renderWords();notify("Local learning data cleared.")}};
stats();window.dispatchEvent(new CustomEvent("lenlang:data-changed",{detail:data}));if(!speechSupported)$("voiceHint").textContent="Speech recognition support varies. Try Chrome on Android or desktop.";
})();