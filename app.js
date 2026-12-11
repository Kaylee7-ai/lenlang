(()=>{
const $=id=>document.getElementById(id);
const runtimeFallback=$("runtimeFallback");
function showRuntimeFallback(){if(runtimeFallback)runtimeFallback.hidden=false}
window.addEventListener("error",event=>{if(event instanceof ErrorEvent)showRuntimeFallback()});
window.addEventListener("unhandledrejection",showRuntimeFallback);
$("runtimeRetry")?.addEventListener("click",()=>window.location.reload());
const KEY="lenlang_local_v1",defaults={minutes:0,sessions:0,words:[],history:[]};
let data;try{data=Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){data={...defaults}}
let active=false,paused=false,lang="es-ES",seconds=0,timer=null,conversation=[];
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
 $("orb").classList.remove("listening","speaking","processing","error","paused","user_speaking");
 if(["listening","speaking","processing","error","paused","user_speaking"].includes(s))$("orb").classList.add(s);
 const labels={idle:"Ready when you are",connecting:"Connecting…",listening:"Listening…",user_speaking:"You're speaking…",processing:"Thinking of a helpful reply…",speaking:"AI companion is speaking…",interrupted:"Interrupted — your turn",paused:"Session paused",error:"Connection needs attention",ended:"Session ended",ready:"Ready when you are"};
 $("voiceState").textContent=labels[s]||labels.ready;
 const status=$("connectionStatus");if(status)status.textContent=({connecting:"Connecting",processing:"Working",listening:"Microphone active",speaking:"Tutor speaking",error:"Reconnecting needed",paused:"Paused",ended:"Session ended",ready:"Not connected"})[s]||"Connected";
}

let realtimePeer=null,realtimeChannel=null,micStream=null,remoteAudio=null,realtimeConnected=false,assistantDraft="",learnerSpeaking=false;
function stopRealtime(){
 learnerSpeaking=false;
 try{realtimeChannel?.close()}catch(e){} realtimeChannel=null;
 try{realtimePeer?.close()}catch(e){} realtimePeer=null;
 try{micStream?.getTracks().forEach(track=>track.stop())}catch(e){} micStream=null;
 realtimeConnected=false;
 if(remoteAudio){remoteAudio.pause();remoteAudio.srcObject=null;remoteAudio.remove();remoteAudio=null}
}
function sendRealtimeEvent(event){if(realtimeChannel?.readyState==="open")realtimeChannel.send(JSON.stringify(event))}
function addTranscript(who,text){const clean=String(text||"").trim();if(clean)message(who,clean)}
function onRealtimeEvent(event){
 if(!event||typeof event!=="object")return;
 if(event.type==="input_audio_buffer.speech_started"){learnerSpeaking=true;state("user_speaking");$("voiceHint").textContent="I’m listening. You can interrupt me whenever you like.";$("interim").textContent="You're speaking…";assistantDraft="";return}
 if(event.type==="input_audio_buffer.speech_stopped"){learnerSpeaking=false;state("processing");$("voiceHint").textContent="Following what you said…";$("interim").textContent="";return}
 if(event.type==="conversation.item.input_audio_transcription.completed"){const transcript=event.transcript||event.item?.content?.map(x=>x.transcript||"").join(" ")||"";if(transcript.trim())addTranscript("user",transcript);return}
 if(event.type==="response.output_audio_transcript.delta"||event.type==="response.audio_transcript.delta"){assistantDraft+=event.delta||"";$("interim").textContent=assistantDraft;state("speaking");return}
 if(event.type==="response.output_audio_transcript.done"||event.type==="response.audio_transcript.done"){const transcript=event.transcript||assistantDraft;if(transcript.trim())addTranscript("assistant",transcript);assistantDraft="";$("interim").textContent="";return}
 if(event.type==="response.created"){state("processing");return}
 if(event.type==="response.audio.delta"||event.type==="response.output_audio.delta"){state("speaking");return}
 if(event.type==="response.done"){if(active&&!paused&&!learnerSpeaking){state("listening");$("voiceHint").textContent="Go on — I'm listening."}return}
 if(event.type==="error"){const detail=event.error?.message||"The live tutor connection reported an error.";$("voiceHint").textContent=detail;state("error");notify(detail)}
}
function sessionSettings(){
 const profile=window.lenlangProfile||{};
 let setup={};try{setup=JSON.parse(localStorage.getItem("lenlang_first_setup_v1")||"{}")}catch(e){}
 const target=profile.target_language||setup.target_language||localStorage.getItem("lenlang_learning_language")||"en";
 const support=profile.explanation_language||setup.explanation_language||$("explanationLanguage")?.value||"en";
 let mastery={};try{mastery=JSON.parse(localStorage.getItem("lenlang_pair_mastery_"+target+"_"+support)||"{}")}catch(e){}
 const level=mastery.level||profile.proficiency||setup.proficiency||$("level")?.value||"Beginner";
 const percentages={complete_beginner:10,beginner:25,elementary:40,intermediate:60,upper_intermediate:75,advanced:90,A1:10,A2:25,B1:40,B2:60,C1:75,C2:90};
 const percent=Number(profile.target_language_percent??(percentages[level]??10));
 return {target_language:target,level,learning_goal:profile.learning_goal||setup.learning_goal||"everyday_conversation",topic:$("topic")?.value||"Open conversation",correction_mode:$("correction")?.value||profile.correction_mode||"gentle",explanation_language:support,target_language_percent:percent,personality:profile.personality||"friendly",explanation_level:profile.explanation_level||"simple",voice_speed:$("voiceSpeed")?.value||profile.voice_speed||"normal"};
}
window.addEventListener("lenlang:first-setup-complete",e=>{
 const setup=e.detail||{};const locales={fr:"fr-FR",es:"es-ES",en:"en-US",de:"de-DE",it:"it-IT",pt:"pt-PT",ja:"ja-JP",ko:"ko-KR",zh:"zh-CN",ar:"ar-SA",hi:"hi-IN",sw:"sw-KE",tw:"tw-GH",gaa:"gaa-GH",ee:"ee-GH",ha:"ha-NG",yo:"yo-NG"};
 if(locales[setup.target_language])lang=locales[setup.target_language];
 if($("language")&&locales[setup.target_language])$("language").value=locales[setup.target_language];
});
function selectedLanguagePair(){
 let setup={};try{setup=JSON.parse(localStorage.getItem("lenlang_first_setup_v1")||"{}")}catch(e){}
 const profile=window.lenlangProfile||{};
 return {target:profile.target_language||setup.target_language||localStorage.getItem("lenlang_learning_language")||"en",support:profile.explanation_language||setup.explanation_language||"en"};
}
function localeForCode(code){
 const map={en:"en-US",fr:"fr-FR",es:"es-ES",de:"de-DE",it:"it-IT",pt:"pt-PT",ja:"ja-JP",ko:"ko-KR",zh:"zh-CN",ar:"ar-SA",hi:"hi-IN",sw:"sw-KE",tw:"tw-GH",gaa:"gaa-GH",ee:"ee-GH",ha:"ha-NG",yo:"yo-NG"};
 return map[code]||code;
}
function syncTutorLanguageControls(){
 const pair=selectedLanguagePair(),select=$("language"),support=$("explanationLanguage");
 const targetLocale=localeForCode(pair.target);
 if(select&&!Array.from(select.options).some(o=>o.value===targetLocale)){
  const learn=$("learnLanguage"),opt=learn&&Array.from(learn.options).find(o=>o.value===pair.target);
  const option=document.createElement("option");option.value=targetLocale;option.textContent=(opt?.textContent||pair.target)+" (selected course)";select.append(option);
 }
 if(select)select.value=targetLocale;
 if(support)support.value=pair.support;
 lang=targetLocale;
}
function mountTeachingLanguageControl(){
 const targetLabel=$("language")?.closest("label");if(!targetLabel||$("explanationLanguage"))return;
 const label=document.createElement("label");label.textContent="Teaching / explanation language";
 const select=document.createElement("select");select.id="explanationLanguage";
 const learn=$("learnLanguage");
 if(learn){Array.from(learn.options).forEach(o=>{const opt=document.createElement("option");opt.value=o.value;opt.textContent=o.textContent;select.append(opt)})}
 if(!Array.from(select.options).some(o=>o.value==="en")){const o=document.createElement("option");o.value="en";o.textContent="English";select.prepend(o)}
 label.append(select);targetLabel.insertAdjacentElement("afterend",label);
 select.addEventListener("change",()=>{let setup={};try{setup=JSON.parse(localStorage.getItem("lenlang_first_setup_v1")||"{}")}catch(e){}setup.explanation_language=select.value;localStorage.setItem("lenlang_first_setup_v1",JSON.stringify(setup));window.lenlangProfile=window.lenlangProfile||{};window.lenlangProfile.explanation_language=select.value;window.dispatchEvent(new CustomEvent("lenlang:language-pair-changed"));});
}
async function persistTutorProgress(durationSeconds){
 const client=window.lenlangClient;if(!client)return;
 const {data,error}=await client.auth.getSession();if(error||!data?.session?.user)return;
 const pair=selectedLanguagePair(),item="voice-"+Date.now();
 const result=await client.from("language_pair_progress").upsert({user_id:data.session.user.id,target_language:pair.target,support_language:pair.support,item_key:item,item_type:"tutor_session",status:"completed",attempts:1,last_seen_at:new Date().toISOString(),updated_at:new Date().toISOString(),score:null});
 if(result.error)throw result.error;
}
async function connectRealtime(){
 const client=window.lenlangClient,cfg=window.LENLANG_CONFIG||{};
 if(!client||!cfg.supabaseUrl||!cfg.supabasePublishableKey)throw new Error("Please sign in before starting a live lesson.");
 if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw new Error("This browser does not support live voice. Please use an up-to-date browser with microphone access.");
 const {data:sessionData,error:sessionError}=await client.auth.getSession();
 if(sessionError||!sessionData?.session?.access_token)throw new Error("Your sign-in session has expired. Please sign in again.");
 state("connecting");$("voiceHint").textContent="Requesting microphone permission…";
 micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 realtimePeer=new RTCPeerConnection();
 remoteAudio=document.createElement("audio");remoteAudio.autoplay=true;remoteAudio.playsInline=true;
 const volume=$("voiceVolume")?.value||window.lenlangProfile?.voice_volume||"normal";
 remoteAudio.volume=({quiet:.45,normal:.7,loud:.9,extra_loud:1})[volume]??.7;document.body.appendChild(remoteAudio);
 realtimePeer.ontrack=event=>{remoteAudio.srcObject=event.streams[0];remoteAudio.play().catch(()=>{})};
 micStream.getTracks().forEach(track=>realtimePeer.addTrack(track,micStream));
 realtimeChannel=realtimePeer.createDataChannel("lenlang-events");
 realtimeChannel.onmessage=event=>{try{onRealtimeEvent(JSON.parse(event.data))}catch(e){}};
 realtimeChannel.onopen=()=>{realtimeConnected=true;state("listening");$("voiceHint").textContent="Connected. Say hello — or jump straight into a conversation.";sendRealtimeEvent({type:"response.create"})};
 realtimeChannel.onerror=()=>{state("error");$("voiceHint").textContent="The live conversation channel encountered a problem."};
 realtimePeer.onconnectionstatechange=()=>{const s=realtimePeer?.connectionState;if(s==="failed"||s==="disconnected"){state("error");$("voiceHint").textContent="The live connection was interrupted. End the session and try again."}else if(s==="connected")realtimeConnected=true};
 const offer=await realtimePeer.createOffer();await realtimePeer.setLocalDescription(offer);
 const response=await fetch(cfg.supabaseUrl.replace(/\/$/,"")+"/functions/v1/realtime-session",{method:"POST",headers:{"Content-Type":"application/json","apikey":cfg.supabasePublishableKey,"Authorization":"Bearer "+sessionData.session.access_token},body:JSON.stringify({sdp:offer.sdp,settings:sessionSettings()})});
 if(!response.ok){const detail=await response.json().catch(()=>({}));throw new Error(detail.error||"Could not start the live AI tutor. Check the Realtime service configuration.")}
 const answerSdp=await response.text();await realtimePeer.setRemoteDescription({type:"answer",sdp:answerSdp});
 await new Promise((resolve,reject)=>{if(realtimeChannel.readyState==="open")return resolve();const timeout=setTimeout(()=>reject(new Error("The live voice connection timed out. Please try again.")),15000);realtimeChannel.addEventListener("open",()=>{clearTimeout(timeout);resolve()},{once:true});realtimeChannel.addEventListener("close",()=>{clearTimeout(timeout);reject(new Error("The live voice channel closed unexpectedly."))},{once:true})});
}
async function start(){
 if(active)return;
 if(!window.lenlangCurrentUser){window.dispatchEvent(new CustomEvent("lenlang:require-auth"));notify("Create an account or sign in to begin a live lesson.");return}
 syncTutorLanguageControls();lang=$("language").value;active=true;paused=false;seconds=0;conversation=[];$("roomTitle").textContent=(names[lang]||$("language").selectedOptions[0]?.textContent||"Your language")+" live conversation";
 $("startBtn").disabled=true;$("startBtn").textContent="Connecting…";$("pauseBtn").disabled=true;$("endBtn").disabled=true;$("voiceHint").textContent="Starting your private live voice session…";state("connecting");
 try{await connectRealtime();$("startBtn").textContent="Session active";$("pauseBtn").disabled=false;$("endBtn").disabled=false;timer=setInterval(()=>{if(active&&!paused)seconds++;const m=String(Math.floor(seconds/60)).padStart(2,"0"),s=String(seconds%60).padStart(2,"0");if($("sessionTimer"))$("sessionTimer").textContent=m+":"+s},1000);if($("sessionTimer"))$("sessionTimer").textContent="00:00"}
 catch(error){stopRealtime();active=false;paused=false;$("startBtn").disabled=false;$("startBtn").textContent="♩  Start live session";$("pauseBtn").disabled=true;$("endBtn").disabled=true;state("error");$("voiceHint").textContent=error?.message||"Could not start live voice. Check your connection and microphone permission.";notify($("voiceHint").textContent)}
}
function pause(){
 if(!active||!realtimeConnected)return;paused=!paused;
 if(paused){sendRealtimeEvent({type:"response.cancel"});micStream?.getAudioTracks().forEach(track=>track.enabled=false);if(remoteAudio)remoteAudio.pause();state("paused");$("voiceHint").textContent="Microphone and tutor paused.";$("pauseBtn").textContent="Resume"}
 else{micStream?.getAudioTracks().forEach(track=>track.enabled=true);if(remoteAudio)remoteAudio.play().catch(()=>{});$("pauseBtn").textContent="Pause";state("listening");$("voiceHint").textContent="We're back. Continue whenever you're ready."}
}
function finish(store){
 if(!active)return;active=false;paused=false;clearInterval(timer);stopRealtime();
 if(store){let mins=Math.max(1,Math.round(seconds/60));data.minutes+=mins;data.sessions++;data.history.unshift({id:crypto.randomUUID(),date:new Date().toISOString(),minutes:mins,language:names[lang]||$("language").selectedOptions[0]?.textContent||lang,topic:$("topic").value,duration_seconds:seconds});data.history=data.history.slice(0,40);save();persistTutorProgress(seconds).then(()=>notify("Session and language-pair progress saved.")).catch(()=>notify("Session saved on this device. Cloud course progress could not sync."))}
 $("startBtn").disabled=false;$("startBtn").textContent="♩  Start live session";$("pauseBtn").disabled=true;$("pauseBtn").textContent="Pause";$("endBtn").disabled=true;$("retryTutor").hidden=true;$("textFallback").hidden=true;state("ended");
 if($("sessionTimer"))$("sessionTimer").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");$("voiceHint").textContent="Session ended. Your microphone is off.";
}
$("voiceVolume")?.addEventListener("change",e=>{if(remoteAudio){const levels={quiet:.45,normal:.7,loud:.9,extra_loud:1};remoteAudio.volume=levels[e.target.value]??.7}});
$("voiceSpeed")?.addEventListener("change",()=>notify("Tutor speaking pace is guided by your voice preference."));
$("voiceVolumeSlider")?.addEventListener("input",e=>{const n=Number(e.target.value),levels={quiet:.45,normal:.7,loud:.9,extra_loud:1};const select=$("voiceVolume");select.value=Object.keys(levels).reduce((a,b)=>Math.abs(levels[b]-n)<Math.abs(levels[a]-n)?b:a,"normal");select.dispatchEvent(new Event("change"))});
$("voiceVolume")?.addEventListener("change",e=>{const levels={quiet:.45,normal:.7,loud:.9,extra_loud:1};if($("voiceVolumeSlider"))$("voiceVolumeSlider").value=levels[e.target.value]});
$("sendText")?.addEventListener("click",()=>{const value=$("textMessage").value.trim();if(!value||!realtimeConnected)return;$("textMessage").value="";addTranscript("user",value);sendRealtimeEvent({type:"conversation.item.create",item:{type:"message",role:"user",content:[{type:"input_text",text:value}]}});sendRealtimeEvent({type:"response.create"})});
$("textMessage")?.addEventListener("keydown",e=>{if(e.key==="Enter")$("sendText").click()});
mountTeachingLanguageControl();syncTutorLanguageControls();window.addEventListener("lenlang:first-setup-complete",()=>{syncTutorLanguageControls();});window.addEventListener("lenlang:profile-ready",()=>{syncTutorLanguageControls();});window.addEventListener("lenlang:language-pair-changed",()=>{syncTutorLanguageControls();});
$("startBtn").addEventListener("click",start);$("pauseBtn").addEventListener("click",pause);$("endBtn").addEventListener("click",()=>finish(true));
$("language").addEventListener("change",()=>{if(!active){lang=$("language").value;$("roomTitle").textContent=names[$("language").value]||$("language").selectedOptions[0]?.textContent||"Language";let setup={};try{setup=JSON.parse(localStorage.getItem("lenlang_first_setup_v1")||"{}")}catch(e){}const code=Object.keys({en:"en-US",fr:"fr-FR",es:"es-ES",de:"de-DE",it:"it-IT",pt:"pt-PT",ja:"ja-JP",ko:"ko-KR",zh:"zh-CN",ar:"ar-SA",hi:"hi-IN",sw:"sw-KE",tw:"tw-GH",gaa:"gaa-GH",ee:"ee-GH",ha:"ha-NG",yo:"yo-NG"}).find(k=>localeForCode(k)===$("language").value);if(code){setup.target_language=code;localStorage.setItem("lenlang_first_setup_v1",JSON.stringify(setup));window.lenlangProfile=window.lenlangProfile||{};window.lenlangProfile.target_language=code;$("learnLanguage")&&($("learnLanguage").value=code);window.dispatchEvent(new CustomEvent("lenlang:language-pair-changed"))}}});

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
stats();window.dispatchEvent(new CustomEvent("lenlang:data-changed",{detail:data}));
})();