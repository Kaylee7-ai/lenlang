(()=>{
"use strict";
const $=id=>document.getElementById(id);
const SETUP_KEY="lenlang_first_setup_v1";
const languages=[["en","English"],["fr","French"],["es","Spanish"],["pt","Portuguese"],["de","German"],["it","Italian"],["nl","Dutch"],["sv","Swedish"],["pl","Polish"],["uk","Ukrainian"],["ru","Russian"],["el","Greek"],["tr","Turkish"],["ar","Arabic"],["he","Hebrew"],["fa","Persian"],["hi","Hindi"],["bn","Bengali"],["ur","Urdu"],["pa","Punjabi"],["ta","Tamil"],["te","Telugu"],["mr","Marathi"],["zh","Mandarin Chinese"],["ja","Japanese"],["ko","Korean"],["th","Thai"],["vi","Vietnamese"],["id","Indonesian"],["ms","Malay"],["tl","Filipino"],["sw","Swahili"],["am","Amharic"],["ha","Hausa"],["yo","Yoruba"],["ig","Igbo"],["ff","Fula"],["wo","Wolof"],["zu","Zulu"],["af","Afrikaans"],["so","Somali"],["tw","Twi"],["gaa","Ga"],["ee","Ewe"],["ne","Nepali"],["km","Khmer"],["my","Burmese"]];
const supportLanguages=languages;
const goals=[["everyday_conversation","Everyday conversations"],["travel","Travel"],["relocation","Moving to another country"],["education","School and exams"],["work","Business and professional communication"],["academic","Academic development"],["social_conversations","Making friends and socialising"]];
const levels=[["complete_beginner","Complete beginner"],["beginner","Beginner"],["elementary","Elementary"],["intermediate","Intermediate"],["upper_intermediate","Upper intermediate"],["advanced","Advanced"],["placement","Help me find my level"]];
const durations=[5,10,20,30,45,60];
const css=`
#lenlangSplash,#lenlangWelcome{position:fixed;inset:0;z-index:120;background:radial-gradient(ellipse at 50% 35%,#29204e 0%,#111629 43%,#080b15 100%);color:#f7f5ff;display:grid;place-items:center;padding:20px}
#lenlangSplash{transition:opacity .45s ease}
#lenlangSplash.fade{opacity:0;pointer-events:none}
.splash-brand{display:grid;justify-items:center;gap:14px;text-align:center}
.splash-mark{width:72px;height:72px;border-radius:23px;display:grid;place-items:center;background:linear-gradient(145deg,#b39aff,#6950d6);font-size:38px;font-weight:900;box-shadow:0 0 65px #987aff55}
.splash-brand strong{font-size:30px;letter-spacing:-1px}.splash-brand p{color:#b8bfd5;font-size:12px;letter-spacing:1.5px}
.splash-loader{width:110px;height:3px;border-radius:9px;background:#ffffff18;overflow:hidden;margin-top:14px}.splash-loader i{display:block;height:100%;width:35%;background:#b9a6ff;animation:splashmove 1.1s ease-in-out infinite}
@keyframes splashmove{from{transform:translateX(-120%)}to{transform:translateX(330%)}}
#lenlangWelcome{z-index:110;background:#080b15ed;backdrop-filter:blur(16px)}
.welcome-card{width:min(100%,650px);max-height:92dvh;overflow:auto;padding:clamp(20px,5vw,36px);border:1px solid #ffffff20;border-radius:24px;background:radial-gradient(circle at 100% 0%,#6e56bd30,transparent 38%),linear-gradient(145deg,#1a2036,#101625);box-shadow:0 28px 100px #000b}
.welcome-top{display:flex;align-items:center;justify-content:space-between;gap:12px;color:#b8a9ff;font-size:10px;font-weight:800;letter-spacing:1.5px}
.welcome-progress{height:4px;border-radius:10px;background:#ffffff14;margin:16px 0 25px;overflow:hidden}.welcome-progress i{display:block;height:100%;background:linear-gradient(90deg,#9277ff,#65d8c3);transition:width .2s}
.welcome-card h1{font-size:clamp(27px,6vw,39px);line-height:1.1;letter-spacing:-1.3px;margin:8px 0 12px}.welcome-card .welcome-copy{color:#b5bfd5;font-size:13px;line-height:1.7;margin-bottom:22px}
.welcome-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.welcome-choice{min-height:55px;text-align:left;padding:13px 14px;border:1px solid #ffffff20;border-radius:12px;background:#ffffff08;color:#f5f4ff;font-size:12px;cursor:pointer}
.welcome-choice.selected{border-color:#a894ff;background:#8f77ff24;box-shadow:inset 0 0 0 1px #a894ff55}
.welcome-select,.welcome-input{width:100%;min-height:48px;padding:12px;border:1px solid #ffffff25;border-radius:11px;background:#0b1020;color:#fff}
.welcome-actions{display:flex;justify-content:space-between;gap:10px;margin-top:25px}
.welcome-actions button{min-height:46px;padding:11px 18px;border-radius:11px;font-weight:750;cursor:pointer}
.welcome-back{border:1px solid #ffffff25;background:transparent;color:#e5e4f0}.welcome-next{border:0;background:linear-gradient(110deg,#9879ff,#684ed0);color:white;flex:1}
.welcome-note{font-size:10px;line-height:1.6;color:#9fa9c3;margin-top:14px}
.welcome-plan{padding:15px;border:1px solid #ffffff20;border-radius:14px;background:#ffffff08;margin:10px 0;cursor:pointer}
.welcome-plan.selected{border-color:#a894ff;background:#8f77ff20}.welcome-plan strong{display:block;font-size:14px;margin-bottom:5px}.welcome-plan span{font-size:11px;line-height:1.6;color:#b5bfd5}
@media(max-width:480px){.welcome-options{grid-template-columns:1fr}.welcome-card{border-radius:18px;padding:20px}}
`;
const style=document.createElement("style");style.textContent=css;document.head.append(style);
function navigate(id){
 const target=$(id);if(!target)return;
 document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===id));
 document.querySelectorAll("[data-page]").forEach(b=>{const active=b.dataset.page===id;b.classList.toggle("active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 window.scrollTo({top:0,behavior:"smooth"});
}
document.addEventListener("click",event=>{
 const control=event.target.closest("[data-page],[data-go]");
 if(control){const id=control.dataset.page||control.dataset.go;if(id){event.preventDefault();navigate(id)}}
 const home=event.target.closest('a[href="#home"]');if(home){event.preventDefault();navigate("home")}
});
function optionButtons(items,value,field){return '<div class="welcome-options">'+items.map(([v,label])=>'<button type="button" class="welcome-choice'+(value===v?' selected':'')+'" data-value="'+v+'" data-field="'+field+'">'+label+'</button>').join("")+'</div>'}
function startSetup(){
 let saved={target_language:"en",explanation_language:"en",learning_goal:"everyday_conversation",proficiency:"complete_beginner",daily_goal_minutes:10,plan:"free"};
 try{saved={...saved,...JSON.parse(localStorage.getItem(SETUP_KEY)||"{}")}}catch(e){}
 let step=0;
 const splash=document.createElement("div");splash.id="lenlangSplash";splash.innerHTML='<div class="splash-brand"><div class="splash-mark">L</div><strong>Lenlang</strong><p>MAKE ROOM FOR NEW CONVERSATIONS</p><div class="splash-loader"><i></i></div></div>';document.body.append(splash);
 const welcome=document.createElement("div");welcome.id="lenlangWelcome";welcome.hidden=true;document.body.append(welcome);
 const steps=[
  {tag:"01 · YOUR LANGUAGE",title:"What language do you want to learn?",copy:"Choose the language you want to speak, understand and use.",field:"target_language",items:languages},
  {tag:"02 · YOUR SUPPORT",title:"Which language should teach you?",copy:"Your tutor and lesson explanations will use this language when helping you understand your target language.",field:"explanation_language",items:supportLanguages},
  {tag:"03 · YOUR PURPOSE",title:"What are you learning for?",copy:"This helps Lenlang shape the topics, examples and practice activities around your real goals.",field:"learning_goal",items:goals},
  {tag:"04 · YOUR STARTING POINT",title:"How much do you already know?",copy:"Choose your best estimate, or let the short placement check help you find a starting point.",field:"proficiency",items:levels},
  {tag:"05 · YOUR ROUTINE",title:"How long would you like to study each day?",copy:"Your daily study time can be split between lessons, reading, listening, quizzes and AI speaking practice.",field:"daily_goal_minutes",items:durations.map(n=>[String(n),n+" minutes a day"])},
  {tag:"06 · YOUR PLAN",title:"Choose how you want to start.",copy:"You can learn with free structured lessons and quizzes. Premium AI tutoring is planned, but paid subscriptions and checkout are not active yet.",field:"plan",plans:true}
 ];
 function render(){
  const s=steps[step],value=String(saved[s.field]??"");
  let body=s.plans?
   '<div class="welcome-plan'+(saved.plan==="free"?' selected':'')+'" data-plan="free"><strong>Free learning · Start now</strong><span>Structured lessons, quizzes, vocabulary, stories, culture and progress tracking. No payment required.</span></div><div class="welcome-plan'+(saved.plan==="premium_preview"?' selected':'')+'" data-plan="premium_preview"><strong>Premium AI Tutor · Preview interest</strong><span>Designed for live AI speaking practice and expanded learning tools. Not purchasable yet; selecting this does not start a subscription.</span></div><p class="welcome-note">No card details are requested. You can change your preferences later in Profile.</p>':
   optionButtons(s.items,value,s.field);
  welcome.innerHTML='<section class="welcome-card" role="dialog" aria-modal="true" aria-labelledby="welcomeTitle"><div class="welcome-top"><span>LENLANG · LET’S SET YOU UP</span><span>'+String(step+1).padStart(2,"0")+' / 06</span></div><div class="welcome-progress"><i style="width:'+((step+1)/6*100)+'%"></i></div><h1 id="welcomeTitle">'+s.title+'</h1><p class="welcome-copy">'+s.copy+'</p>'+body+'<div class="welcome-actions">'+(step?'<button type="button" class="welcome-back" id="welcomeBack">Back</button>':'<span></span>')+'<button type="button" class="welcome-next" id="welcomeNext">'+(step===5?'Finish setup':'Continue')+'</button></div></section>';
  welcome.querySelectorAll("[data-field]").forEach(b=>b.addEventListener("click",()=>{saved[b.dataset.field]=b.dataset.value;render()}));
  welcome.querySelectorAll("[data-plan]").forEach(b=>b.addEventListener("click",()=>{saved.plan=b.dataset.plan;render()}));
  welcome.querySelector("#welcomeBack")?.addEventListener("click",()=>{step=Math.max(0,step-1);render()});
  welcome.querySelector("#welcomeNext").addEventListener("click",()=>{
   if(s.plans){finish();return}
   if(!saved[s.field]){const first=welcome.querySelector("[data-field]");first?.focus();return}
   step=Math.min(5,step+1);render();
  });
 }
 function finish(){
  saved.daily_goal_minutes=Number(saved.daily_goal_minutes)||10;
  saved.onboarding_completed=true;
  saved.completed_at=new Date().toISOString();
  localStorage.setItem(SETUP_KEY,JSON.stringify(saved));
  localStorage.setItem("lenlang_learning_language",saved.target_language);
  const learning=$("learnLanguage");if(learning)learning.value=saved.target_language;
  const language=$("language");if(language){const locale=({en:"en-US",fr:"fr-FR",es:"es-ES",de:"de-DE",it:"it-IT",pt:"pt-PT",zh:"zh-CN",ja:"ja-JP",ko:"ko-KR",ar:"ar-SA",hi:"hi-IN",sw:"sw-KE",tw:"tw-GH",gaa:"gaa-GH",ee:"ee-GH",ha:"ha-NG",yo:"yo-NG"})[saved.target_language]||saved.target_language;if(locale&&[...language.options].some(o=>o.value===locale))language.value=locale}
  if($("level"))$("level").value=({complete_beginner:"Beginner",beginner:"Beginner",elementary:"Elementary",intermediate:"Intermediate",upper_intermediate:"Upper intermediate",advanced:"Advanced",placement:"Beginner"})[saved.proficiency]||"Beginner";
  const goal=$("dailyGoalTarget");if(goal)goal.textContent=saved.daily_goal_minutes;
  welcome.remove();navigate("home");
  window.dispatchEvent(new CustomEvent("lenlang:first-setup-complete",{detail:saved}));
 }
 render();
 setTimeout(()=>{splash.classList.add("fade");setTimeout(()=>{splash.remove();if(!localStorage.getItem(SETUP_KEY)){welcome.hidden=false;render()}},460)},1250);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",startSetup,{once:true});else startSetup();
})();
