(()=>{
"use strict";
const $=id=>document.getElementById(id);
const STORE="lenlang_learning_v1";
const state={client:null,user:null,language:localStorage.getItem("lenlang_learning_language")||(function(){try{return JSON.parse(localStorage.getItem("lenlang_first_setup_v1")||"{}").target_language||"en"}catch(e){return "fr"}})(),courses:[],units:[],lessons:[],progress:{},attempts:[],features:{scenarios:[],words:[],stories:[],culture:[],challenges:[],placement:[],reviews:[],cloudMistakes:[],certificates:[],challengeCompletions:[]},currentLesson:null,quiz:[],quizIndex:0,answers:[],quizSource:"centre",quizType:"mixed",busy:false};
const langNames={fr:"French",es:"Spanish",en:"English",de:"German",it:"Italian",pt:"Portuguese",ja:"Japanese",ko:"Korean",zh:"Mandarin Chinese",ar:"Arabic",hi:"Hindi",sw:"Swahili",tw:"Twi",gaa:"Ga",ee:"Ewe",ha:"Hausa",yo:"Yoruba"};
function local(){try{return JSON.parse(localStorage.getItem(STORE)||"{}")}catch(e){return {progress:{},attempts:[],mistakes:[]}}}
function saveLocal(){const d=local();d.progress=state.progress;d.attempts=state.attempts.slice(-100);localStorage.setItem(STORE,JSON.stringify(d))}
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function showToast(t){const el=$("toast");if(el){el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}}
function targetCode(){return state.language}
function setLanguage(code){state.language=code;state.currentLesson=null;localStorage.setItem("lenlang_learning_language",code);renderCourse();renderQuizHome();renderRevision();renderLearningStats();renderFeatureHub();loadLearning()}
function init(){
 document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.page==="learn")renderCourse();if(b.dataset.page==="explore")renderFeatureHub();if(b.dataset.page==="quizzes")renderQuizHome();if(b.dataset.page==="revision")renderRevision()}));
 const select=$("learnLanguage");if(select){select.value=state.language;select.addEventListener("change",()=>setLanguage(select.value))}
 $("quizStart")?.addEventListener("click",()=>startQuiz(null,$("quizFormat")?.value||"mixed"));
 $("revisionStart")?.addEventListener("click",startRevision);
 $("lessonBack")?.addEventListener("click",()=>{state.currentLesson=null;renderCourse();});
 $("quizExit")?.addEventListener("click",()=>{showArea("quizHome");});
 window.addEventListener("lenlang:auth",e=>{state.client=window.lenlangClient||null;state.user=e.detail?.user||null;loadLearning()});
 window.addEventListener("lenlang:profile-ready",e=>{const target=e.detail?.target_language;if(target){state.language=target;localStorage.setItem("lenlang_learning_language",target);const s=$("learnLanguage");if(s)s.value=target}loadLearning()});
 window.addEventListener("lenlang:first-setup-complete",e=>{const setup=e.detail||{};if(setup.target_language){state.language=setup.target_language;localStorage.setItem("lenlang_learning_language",setup.target_language);const s=$("learnLanguage");if(s)s.value=setup.target_language}state.currentLesson=null;renderCourse();renderQuizHome();renderRevision();renderLearningStats();renderFeatureHub();loadLearning()});
 if(window.lenlangClient){state.client=window.lenlangClient;state.user=window.lenlangCurrentUser||null}
 loadLearning();
}
function showArea(which){["courseArea","lessonArea","quizHome","quizPlay","quizResult"].forEach(id=>{const el=$(id);if(el)el.hidden=id!==which})}
async function loadLearning(){
 if(state.busy)return;state.busy=true;
 try{
  if(!state.client&&window.lenlangClient)state.client=window.lenlangClient;
  if(state.client){
   const c=await state.client.from("learning_courses").select("*").eq("is_published",true).order("sort_order");
   if(c.error)throw c.error;state.courses=c.data||[];
   const u=await state.client.from("learning_units").select("*").order("sort_order");
   if(u.error)throw u.error;state.units=u.data||[];
   const l=await state.client.from("learning_lessons").select("*").order("sort_order");
   if(l.error)throw l.error;state.lessons=l.data||[];
   const code=targetCode(),today=new Date().toISOString().slice(0,10);
   const [sc,wod,stories,culture,challenges,placement]=await Promise.all([
    state.client.from("learning_scenarios").select("*").eq("language_code",code).eq("is_published",true),
    state.client.from("learning_words_of_day").select("*").eq("language_code",code).order("publish_date"),
    state.client.from("learning_stories").select("*").eq("language_code",code).eq("is_published",true),
    state.client.from("learning_culture_lessons").select("*").eq("language_code",code).eq("is_published",true),
    state.client.from("learning_daily_challenges").select("*").eq("language_code",code).order("challenge_date"),
    state.client.from("learning_placement_questions").select("*").eq("language_code",code).order("sort_order")
   ]);
   const dayIndex=Math.floor(Date.now()/86400000);state.features.scenarios=sc.data||[];state.features.words=(wod.data||[]).length?[wod.data[dayIndex%(wod.data||[]).length]]:[];state.features.stories=stories.data||[];state.features.culture=culture.data||[];state.features.challenges=(challenges.data||[]).length?[challenges.data[dayIndex%(challenges.data||[]).length]]:[];state.features.placement=placement.data||[];
   if(state.user){
    const [p,a,reviews,mistakes,certificates,challengeCompletions]=await Promise.all([
     state.client.from("lesson_progress").select("*").eq("user_id",state.user.id),
     state.client.from("quiz_attempts").select("*").eq("user_id",state.user.id).order("created_at",{ascending:false}).limit(60),
     state.client.from("learning_vocabulary_reviews").select("*").eq("user_id",state.user.id).order("due_at"),
     state.client.from("learning_mistakes").select("*").eq("user_id",state.user.id).eq("resolved",false).order("due_at"),
     state.client.from("learning_certificates").select("*").eq("user_id",state.user.id),
     state.client.from("learning_challenge_completions").select("*").eq("user_id",state.user.id)
    ]);
    if(p.error)throw p.error;if(a.error)throw a.error;
    state.features.reviews=reviews.data||[];state.features.cloudMistakes=mistakes.data||[];state.features.certificates=certificates.data||[];state.features.challengeCompletions=challengeCompletions.data||[];
    state.progress={};(p.data||[]).forEach(x=>state.progress[x.lesson_id]=x);
    state.attempts=a.data||[];
   }else{
    const d=local();state.progress=d.progress||{};state.attempts=d.attempts||[];
   }
  }else{
   const d=local();state.progress=d.progress||{};state.attempts=d.attempts||[];
  }
  renderCourse();renderQuizHome();renderRevision();renderLearningStats();renderFeatureHub();
 }catch(err){console.error("Learning centre:",err);const status=$("learningStatus");if(status)status.textContent="Learning content could not load. Please refresh and try again."}
 finally{state.busy=false}
}
function courseForLanguage(){if(!localStorage.getItem("lenlang_learning_language")&&window.lenlangProfile?.target_language){state.language=window.lenlangProfile.target_language;const s=$("learnLanguage");if(s)s.value=state.language}return state.courses.find(c=>c.language_code===targetCode())}
function lessonsForCourse(course){if(!course)return [];const unitIds=state.units.filter(u=>u.course_id===course.id).map(u=>u.id);return state.lessons.filter(l=>unitIds.includes(l.unit_id)).sort((a,b)=>a.sort_order-b.sort_order)}
function completed(id){return state.progress[id]?.status==="completed"}
function renderCourse(){
 const course=courseForLanguage(),wrap=$("courseArea");if(!wrap)return;wrap.replaceChildren();showArea("courseArea");
 if(!course){const setup=(()=>{try{return JSON.parse(localStorage.getItem("lenlang_first_setup_v1")||"{}")}catch(e){return {}}})();const support=setup.explanation_language||window.lenlangProfile?.explanation_language||"en";const supportName=langNames[support]||({gaa:"Ga",tw:"Twi"})[support]||support;wrap.append(node("div","empty-course","Your selected learning language is "+(langNames[targetCode()]||targetCode())+". Your teaching language is "+supportName+". The complete "+(langNames[targetCode()]||targetCode())+" course has not been published yet. Lenlang will not replace it with French or another language. Your selection is saved; this course pack is still being prepared."));if($("learnCompleted"))$("learnCompleted").textContent="0";if($("learnTotal"))$("learnTotal").textContent="0";return}
 const ls=lessonsForCourse(course),done=ls.filter(l=>completed(l.id)).length;
 const hero=node("div","learn-course-hero");const tag=node("p","eyebrow",course.language_name.toUpperCase()+" · "+course.cefr_level+" FOUNDATION");const h=node("h2","",course.title);const desc=node("p","",course.description);const track=node("div","learn-track");const fill=node("i");fill.style.width=(ls.length?done/ls.length*100:0)+"%";track.append(fill);const count=node("small","",done+" of "+ls.length+" lessons completed");hero.append(tag,h,desc,track,count);wrap.append(hero);
 const grouped={};ls.forEach(l=>(grouped[l.unit_id]||(grouped[l.unit_id]=[])).push(l));
 state.units.filter(u=>u.course_id===course.id).forEach(u=>{
  const section=node("section","learn-unit");section.append(node("div","learn-unit-head"));section.firstChild.append(node("div","", "UNIT "+u.sort_order.toString().padStart(2,"0")),node("h3","",u.title),node("p","",u.description));
  (grouped[u.id]||[]).forEach((l,i)=>{
   const prev=(grouped[u.id]||[])[i-1],isLocked=prev&&!completed(prev.id),p=state.progress[l.id];
   const card=node("article","lesson-card"+(completed(l.id)?" is-done":"")+(isLocked?" is-locked":""));
   const icon=node("div","lesson-icon",completed(l.id)?"✓":l.lesson_type==="checkpoint"?"★":"✦");
   const body=node("div","lesson-card-body");body.append(node("strong","",l.title),node("p","",l.estimated_minutes+" min · "+(l.lesson_type==="checkpoint"?"Checkpoint":"Lesson")));
   const status=node("span","lesson-status",completed(l.id)?"Completed":isLocked?"Complete the previous lesson first":p?"In progress":"Not started");
   const btn=node("button",completed(l.id)?"secondary":"primary",completed(l.id)?"Review lesson":isLocked?"Locked":"Start lesson");btn.type="button";btn.disabled=!!isLocked;btn.addEventListener("click",()=>openLesson(l));
   card.append(icon,body,status,btn);section.append(card);
  });
  wrap.append(section);
 });
}
function speak(text,lang){if(!("speechSynthesis" in window)){showToast("Audio playback is not supported by this browser.");return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang==="fr"?"fr-FR":lang==="es"?"es-ES":"en-US";u.rate=.82;speechSynthesis.speak(u)}
async function saveVocabulary(v){
 const data=window.lenlangLocalData?.();if(!data||!window.lenlangReplaceData){showToast("Open your vocabulary bank to save this expression.");return}
 const language=langNames[targetCode()]||targetCode();
 if((data.words||[]).some(w=>w.word===v.term&&w.language===language)){showToast("That expression is already in your word bank.");return}
 data.words=data.words||[];data.words.unshift({id:crypto.randomUUID(),word:v.term,meaning:v.meaning||"Meaning to review",language,example_sentence:v.example||null,pronunciation:v.pronunciation||null,review_status:"new",learned_at:new Date().toISOString()});
 window.lenlangReplaceData(data);window.dispatchEvent(new CustomEvent("lenlang:data-changed",{detail:data}));
 if(state.user&&state.client){const r=await state.client.from("learning_vocabulary_reviews").upsert({user_id:state.user.id,language_code:targetCode(),term:v.term,meaning:v.meaning||"",example:v.example||null,due_at:new Date().toISOString(),interval_days:0,ease_factor:2.5,repetitions:0},{onConflict:"user_id,language_code,term"});if(r.error)console.warn("Spaced repetition sync:",r.error)}
 showToast("Saved. Lenlang will bring it back for review.");
}
function openLesson(lesson){
 state.currentLesson=lesson;const c=lesson.content||{},wrap=$("lessonArea");wrap.replaceChildren();showArea("lessonArea");
 const head=node("div","lesson-top");const back=node("button","text-button","← Back to course");back.addEventListener("click",()=>{state.currentLesson=null;renderCourse()});head.append(back,node("span","eyebrow",(langNames[targetCode()]||"Language")+" · "+lesson.estimated_minutes+" MIN"));wrap.append(head);
 wrap.append(node("h2","lesson-title",lesson.title),node("p","lesson-intro",c.intro||""));
 const objectives=node("div","lesson-objectives");objectives.append(node("strong","","By the end, you can:"));(c.objectives||[]).forEach(x=>objectives.append(node("span","objective-chip","✓ "+x)));wrap.append(objectives);
 if(c.explanation){const panel=node("section","lesson-explain");panel.append(node("p","eyebrow","QUICK EXPLANATION"),node("p","",c.explanation));wrap.append(panel)}
 if((c.vocabulary||[]).length){const sec=node("section","lesson-block");sec.append(node("h3","","Words to know"),node("p","muted","Listen, read the meaning, then try saying each expression."));const grid=node("div","vocab-learning-grid");c.vocabulary.forEach(v=>{const card=node("article","vocab-learning-card");const top=node("div","vocab-term");top.append(node("strong","",v.term));const play=node("button","audio-button","▶ Listen");play.type="button";play.addEventListener("click",()=>speak(v.term,targetCode()));top.append(play);card.append(top,node("p","",v.meaning));if(v.pronunciation)card.append(node("small","", "Pronunciation guide: "+v.pronunciation));if(v.example)card.append(node("p","vocab-example",v.example));const save=node("button","secondary vocab-save","＋ Save to word bank");save.type="button";save.addEventListener("click",()=>saveVocabulary(v));card.append(save);grid.append(card)});sec.append(grid);wrap.append(sec)}
 if((c.examples||[]).length){const sec=node("section","lesson-block");sec.append(node("h3","","See it in context"));c.examples.forEach(x=>{const row=node("div","example-row");row.append(node("strong","",x.target),node("span","",x.translation));const b=node("button","audio-button","▶");b.addEventListener("click",()=>speak(x.target,targetCode()));row.append(b);sec.append(row)});wrap.append(sec)}
 if(c.reading){const sec=node("section","reading-card");sec.append(node("p","eyebrow","READ & UNDERSTAND"),node("h3","",c.reading.title),node("p","reading-text",c.reading.text));(c.reading.questions||[]).forEach(q=>sec.append(node("p","reading-question","Check: "+q.prompt)));wrap.append(sec)}
 const quiz=node("div","lesson-cta");quiz.append(node("div","","Ready to check what you learned?"),node("p","muted","Pass with at least 70% to mark this lesson complete and unlock the next one."));const b=node("button","primary","Take lesson quiz →");b.addEventListener("click",()=>startQuiz(lesson,"mixed"));quiz.append(b);wrap.append(quiz);
 if(completed(lesson.id))wrap.append(node("p","completion-note","✓ You have completed this lesson. You can revisit it at any time."));
}
function renderQuizHome(){
 const el=$("quizHome");if(!el)return;el.replaceChildren();showArea("quizHome");
 const types=[["mixed","Mixed practice","A balanced mix of question styles."],["choice","Quick choice","Check understanding with multiple choice."],["translation","Translation","Recall and type the right expression."],["listening","Listening","Listen carefully and identify the phrase."],["order","Sentence builder","Put words in the correct order."],["reading","Reading comprehension","Read a passage and answer questions."]];
 const grid=node("div","quiz-type-grid");types.forEach(t=>{const card=node("button","quiz-type-card");card.type="button";card.append(node("span","quiz-type-icon",t[0]==="mixed"?"✦":t[0]==="choice"?"☷":t[0]==="translation"?"文":t[0]==="listening"?"♫":t[0]==="order"?"↔":"▤"),node("strong","",t[1]),node("small","",t[2]));card.addEventListener("click",()=>startQuiz(null,t[0]));grid.append(card)});el.append(grid);
 const recent=node("section","recent-quiz");recent.append(node("h3","","Your recent quiz results"));if(!state.attempts.length)recent.append(node("p","muted","Your quiz history will appear here after your first attempt."));else state.attempts.slice(0,5).forEach(a=>recent.append(node("div","recent-quiz-row",(a.quiz_type||"Quiz")+" · "+a.score+"% · "+new Date(a.created_at||Date.now()).toLocaleDateString())));el.append(recent);
 const review=node("button","text-button","Open your revision centre →");review.addEventListener("click",()=>{const b=document.querySelector('[data-page="revision"]');b?.click()});el.append(review);
}
function allQuestions(){
 const pool=[];state.lessons.filter(l=>{const u=state.units.find(x=>x.id===l.unit_id);const c=state.courses.find(x=>x.id===u?.course_id);return c?.language_code===targetCode()}).forEach(l=>{(l.content?.questions||[]).forEach(q=>pool.push({...q,lesson_id:l.id,lesson_title:l.title}));(l.content?.reading?.questions||[]).forEach(q=>pool.push({...q,type:"reading",passage:l.content.reading.text,reading_title:l.content.reading.title,lesson_id:l.id,lesson_title:l.title}))});return pool;
}
function startQuiz(lesson,type){
 let pool=lesson?((lesson.content?.questions||[]).concat((lesson.content?.reading?.questions||[]).map(q=>({...q,type:"reading",passage:lesson.content.reading.text,reading_title:lesson.content.reading.title})))).map(q=>({...q,lesson_id:lesson.id,lesson_title:lesson.title})):allQuestions();
 if(type==="choice")pool=pool.filter(q=>q.type==="choice");
 if(type==="translation")pool=pool.filter(q=>q.type==="text");
 if(type==="reading")pool=pool.filter(q=>q.type==="reading");
 if(type==="listening")pool=pool.filter(q=>q.type==="listening");
 if(type==="order")pool=pool.filter(q=>q.type==="order");
 if(type==="mixed")pool=pool.filter(q=>["choice","text","reading","listening","order"].includes(q.type));
 if(!pool.length){showToast("More questions in this format are being added to this course.");return}
 pool=pool.sort(()=>Math.random()-.5).slice(0,lesson?pool.length:Math.min(5,pool.length));
 state.quiz=pool;state.quizIndex=0;state.answers=[];state.quizType=type;state.quizSource=lesson?"lesson":"centre";state.quizLesson=lesson||null;renderQuestion();showArea("quizPlay");
}
function renderQuestion(){
 const wrap=$("quizPlay");wrap.replaceChildren();const q=state.quiz[state.quizIndex];if(!q)return;
 const top=node("div","quiz-progress-head");top.append(node("span","eyebrow","QUESTION "+(state.quizIndex+1)+" OF "+state.quiz.length));top.append(node("span","",Math.round(state.quizIndex/state.quiz.length*100)+"%"));const bar=node("div","learn-track");const fill=node("i");fill.style.width=(state.quizIndex/state.quiz.length*100)+"%";bar.append(fill);wrap.append(top,bar);
 if(q.passage){const passage=node("section","reading-card");passage.append(node("p","eyebrow",q.reading_title||"READING"),node("p","reading-text",q.passage));wrap.append(passage)}
 wrap.append(node("h2","quiz-question",q.prompt));
 let selectedValue=null;let getSelected=()=>selectedValue;
 const options=node("div","quiz-options");
 if(q.type==="text"){
  const input=node("input","quiz-answer");input.type="text";input.placeholder="Type your answer…";input.autocomplete="off";options.append(input);getSelected=()=>input.value.trim();
 }else if(q.type==="order"){
  const assembled=node("div","sentence-assembled","Tap the words in the correct order…");options.append(assembled);
  const tokens=(q.tokens||[]).slice().sort(()=>Math.random()-.5);
  tokens.forEach(token=>{const b=node("button","quiz-option",token);b.type="button";b.addEventListener("click",()=>{if(b.disabled)return;selectedValue=(selectedValue?selectedValue+" ":"")+token;b.disabled=true;b.classList.add("selected");assembled.textContent=selectedValue});options.append(b)});
  getSelected=()=>selectedValue;
 }else{
  if(q.type==="listening"){const play=node("button","audio-button listening-play","▶ Play audio");play.addEventListener("click",()=>speak(q.audioText||"",targetCode()));options.append(play)}
  (q.options||[]).forEach((opt,i)=>{const b=node("button","quiz-option",opt);b.type="button";b.addEventListener("click",()=>{selectedValue=i;options.querySelectorAll(".quiz-option").forEach(x=>x.classList.remove("selected"));b.classList.add("selected")});options.append(b)});
  getSelected=()=>selectedValue;
 }
 wrap.append(options);const feedback=node("div","quiz-feedback");feedback.hidden=true;wrap.append(feedback);
 const check=node("button","primary quiz-check","Check answer");check.addEventListener("click",()=>{
  const val=getSelected();
  if(val===null||val===undefined||val===""){showToast("Choose or type an answer first.");return}
  let correct=false;
  if(q.type==="text")correct=(q.accepted||[]).some(x=>x.toLowerCase().trim()===String(val).toLowerCase().trim());
  else if(q.type==="order")correct=String(val).toLowerCase().replace(/[!?,.]/g,"").replace(/\s+/g," ").trim()===String(q.answer).toLowerCase().replace(/[!?,.]/g,"").replace(/\s+/g," ").trim();
  else correct=Number(val)===Number(q.answer);
  state.answers.push({question:q.prompt,answer:val,correct,lesson_id:q.lesson_id,explanation:q.explanation||"",question_data:q});
  feedback.hidden=false;feedback.className="quiz-feedback "+(correct?"is-correct":"is-wrong");feedback.append(node("strong","",correct?"Correct!":"Not quite — keep learning."),node("p","",q.explanation||"Review the lesson and try again."));
  options.querySelectorAll("button").forEach(b=>b.disabled=true);options.querySelectorAll(".quiz-option").forEach((b,i)=>{if((q.type==="choice"||q.type==="listening")&&i===Number(q.answer))b.classList.add("answer-correct")});
  check.hidden=true;const next=node("button","primary quiz-check",state.quizIndex===state.quiz.length-1?"See my result":"Next question →");next.addEventListener("click",()=>{state.quizIndex++;if(state.quizIndex>=state.quiz.length)finishQuiz();else renderQuestion()});wrap.append(next);
 });
 wrap.append(check);
}
async function finishQuiz(){
 const total=state.quiz.length,correct=state.answers.filter(a=>a.correct).length,score=Math.round(correct/total*100),passed=score>=70;
 const type=state.quizSource==="lesson"?"lesson":state.quizType||"mixed";
 const attempt={quiz_type:type,score,total_questions:total,correct_answers:correct,answers:state.answers,created_at:new Date().toISOString()};
 if(state.user&&state.client){
  try{const r=await state.client.from("quiz_attempts").insert({user_id:state.user.id,lesson_id:state.quizLesson?.id||null,quiz_type:type,score,total_questions:total,correct_answers:correct,answers:state.answers});if(r.error)throw r.error;attempt.id=r.data?.id}catch(e){console.warn("Quiz attempt could not sync:",e);showToast("Result saved on this device; cloud sync needs attention.")}
 }
 state.attempts.unshift(attempt);
 const missed=state.answers.filter(a=>!a.correct);const d=local();d.mistakes=(d.mistakes||[]).concat(missed.map(m=>({...m,created_at:new Date().toISOString()}))).slice(-100);localStorage.setItem(STORE,JSON.stringify(d));
 if(state.user&&state.client&&missed.length){for(const m of missed){const key=targetCode()+"|"+(m.question||"").slice(0,180);const r=await state.client.from("learning_mistakes").upsert({user_id:state.user.id,language_code:targetCode(),question_key:key,question_data:m.question_data||{prompt:m.question},explanation:m.explanation||"",due_at:new Date().toISOString(),resolved:false},{onConflict:"user_id,question_key"});if(r.error)console.warn("Mistake notebook sync:",r.error)}}
 if(state.quizSource==="revision"){const mastered=new Set(state.answers.filter(x=>x.correct).map(x=>x.question));const notebook=local();notebook.mistakes=(notebook.mistakes||[]).filter(m=>!mastered.has(m.question));localStorage.setItem(STORE,JSON.stringify(notebook))}
 if(state.quizSource==="revision"&&state.user&&state.client){for(const a of state.answers.filter(x=>x.correct)){const m=(state.features.cloudMistakes||[]).find(x=>x.question_key===targetCode()+"|"+(a.question||"").slice(0,180));if(m)await state.client.from("learning_mistakes").update({resolved:true,last_reviewed_at:new Date().toISOString()}).eq("id",m.id).eq("user_id",state.user.id)}}
 if(state.quizLesson){
  const old=state.progress[state.quizLesson.id]||{};const p={user_id:state.user?.id,lesson_id:state.quizLesson.id,status:passed?"completed":"started",best_score:Math.max(Number(old.best_score)||0,score),attempts:(Number(old.attempts)||0)+1,completed_at:passed?new Date().toISOString():old.completed_at||null,updated_at:new Date().toISOString()};
  state.progress[state.quizLesson.id]=p;
  if(state.user&&state.client){const r=await state.client.from("lesson_progress").upsert(p,{onConflict:"user_id,lesson_id"});if(r.error)console.warn("Lesson progress sync:",r.error)}
 }
 saveLocal();renderLearningStats();renderQuizHome();renderRevision();showArea("quizResult");
 const result=$("quizResult");result.replaceChildren();result.append(node("div","quiz-result-icon",passed?"✦":"↻"),node("p","eyebrow",passed?"LESSON PASSED":"KEEP PRACTISING"),node("h2","",score+"%"),node("p","",correct+" out of "+total+" correct answers."));
 result.append(node("p","muted",passed?(state.quizLesson?"Excellent work. You have unlocked the next lesson.":"Great practice. Keep building your skills."):"You need 70% to pass this lesson. Review the explanations and try again."));
 const actions=node("div","quiz-result-actions");const again=node("button","secondary","Try another quiz");again.addEventListener("click",()=>startQuiz(null,"mixed"));const back=node("button","primary","Back to learning");back.addEventListener("click",()=>{if(state.quizLesson){renderCourse()}else showArea("quizHome")});actions.append(again,back);result.append(actions);
}
function reviewItems(){const d=local(),localItems=d.mistakes||[],cloudItems=(state.features.cloudMistakes||[]).map(a=>({question:a.question_data?.prompt||a.question_data?.question,question_data:a.question_data,explanation:a.explanation,created_at:a.created_at,cloud_id:a.id})).concat(state.attempts.flatMap(a=>Array.isArray(a.answers)?a.answers:[]).filter(a=>!a.correct&&a.question_data).map(a=>({...a,created_at:a.created_at||new Date().toISOString()})));const all=localItems.concat(cloudItems);const seen=new Set();return all.filter(m=>{const key=(m.question||"")+"|"+(m.lesson_id||"");if(seen.has(key))return false;seen.add(key);return Boolean(m.question_data)})}
function renderRevision(){
 const el=$("revisionArea");if(!el)return;el.replaceChildren();const mistakes=reviewItems();
 const card=node("div","revision-summary");card.append(node("p","eyebrow","SMART REVIEW"),node("h2","",mistakes.length+" items to revisit"),node("p","muted",mistakes.length?"Your missed answers are collected here so you can practise them again.":"No missed answers yet. Complete a quiz and Lenlang will build your personal review list."));
 if(mistakes.length){const list=node("div","revision-list");mistakes.slice(-8).reverse().forEach(m=>{const row=node("div","revision-row");row.append(node("strong","",m.question),node("small","",m.explanation||"Review this question."));list.append(row)});card.append(list)}
 el.append(card);
}
function startRevision(){
 const mistakes=reviewItems();if(!mistakes.length){showToast("Complete a quiz first to build your review list.");return}
 const qs=mistakes.slice(-10).map(m=>m.question_data).filter(Boolean);
 if(!qs.length){showToast("Your older mistakes need a new quiz attempt to create review questions.");return}
 state.quiz=qs;state.quizIndex=0;state.answers=[];state.quizSource="revision";state.quizLesson=null;state.quizType="revision";renderQuestion();showArea("quizPlay");
}

async function completeDailyChallenge(challenge,code,date){
 localStorage.setItem("lenlang_challenge_"+code+"_"+date,"done");
 if(state.user&&state.client){
  const r=await state.client.from("learning_challenge_completions").upsert({user_id:state.user.id,challenge_id:challenge.id,challenge_date:date},{onConflict:"user_id,challenge_id,challenge_date"});
  if(r.error){showToast("Saved on this device; account sync needs attention.");console.warn(r.error)}
  else state.features.challengeCompletions.push({challenge_id:challenge.id,challenge_date:date});
 }
 renderFeatureHub();showToast("Daily challenge completed. Great consistency!");
}
function featureCard(title,eyebrow,body,action,label){const card=node("article","feature-card");card.append(node("p","eyebrow",eyebrow),node("h3","",title),node("p","",body));if(action){const b=node("button","secondary",label||"Explore");b.type="button";b.addEventListener("click",action);card.append(b)}return card}
function renderFeatureHub(){
 const el=$("featureHub");if(!el)return;el.replaceChildren();const code=targetCode(),name=langNames[code]||code,f=state.features||{};
 const intro=node("div","feature-intro");intro.append(node("p","eyebrow",name.toUpperCase()+" · YOUR PERSONAL LEARNING TOOLKIT"),node("h2","","A smarter way to keep improving"),node("p","muted","All learning tools are part of the free learning path. The AI Tutor is separate."));
 const grid=node("div","feature-grid");el.append(intro,grid);
 (f.scenarios||[]).forEach(s=>grid.append(featureCard(s.title,s.category+" · "+s.level,s.content?.goal||"Practise an everyday situation.",()=>showScenario(s),"Practise scenario →")));
 const word=(f.words||[])[0];if(word)grid.append(featureCard("Word of the day","TODAY'S WORD · "+word.term,word.pronunciation+" · "+word.meaning,()=>showWord(word),"Learn today's word →"));
 (f.stories||[]).forEach(s=>grid.append(featureCard(s.title,"STORY · "+s.cefr_level,s.story_text.slice(0,110)+"…",()=>showStory(s),"Read story →")));
 (f.culture||[]).forEach(c=>grid.append(featureCard(c.title,"CULTURE · "+c.region,c.content?.explanation||"Explore language and culture.",()=>showCulture(c),"Explore culture →")));
 const challenge=(f.challenges||[])[0],date=new Date().toISOString().slice(0,10),done=localStorage.getItem("lenlang_challenge_"+code+"_"+date)==="done"||(f.challengeCompletions||[]).some(x=>x.challenge_id===challenge?.id&&x.challenge_date===date);
 if(challenge)grid.append(featureCard(challenge.title,"DAILY CHALLENGE · "+challenge.reward_points+" POINTS",challenge.instructions,()=>completeDailyChallenge(challenge,code,date),done?"Completed ✓":"I completed it →"));
 const due=(f.reviews||[]).filter(r=>new Date(r.due_at)<=new Date()).length;
 grid.append(featureCard("Spaced repetition","SMART VOCABULARY",due+" words are due for review. Words return at increasing intervals as you remember them.",startVocabularyReview,"Review due words →"));
 grid.append(featureCard("Placement assessment","FIND YOUR STARTING LEVEL",(f.placement||[]).length+" short questions estimate your starting point. This is not an official exam.",startPlacement,"Take placement check →"));
 const course=courseForLanguage(),ls=lessonsForCourse(course),doneCount=ls.filter(l=>completed(l.id)).length,mistakes=(f.cloudMistakes||[]).length;
 grid.append(featureCard("Personal study plan","YOUR NEXT STEPS",doneCount+" of "+ls.length+" lessons completed · "+mistakes+" questions to revisit.",showStudyPlan,"Build my study plan →"));
 const canCert=Boolean(course&&ls.length&&doneCount===ls.length);
 grid.append(featureCard("Course certificate","CELEBRATE YOUR PROGRESS",canCert?"You completed every published lesson in this course.":"Complete every published lesson to unlock a certificate.",canCert?()=>issueCertificate(course):null,canCert?"Generate certificate →":"Certificate locked"));
}
function featureDetail(title,eyebrow){const el=$("featureHub");el.replaceChildren();const back=node("button","text-button","← Back to Discover");back.addEventListener("click",renderFeatureHub);el.append(back,node("p","eyebrow",eyebrow),node("h2","",title));return el}
function showScenario(s){const el=featureDetail(s.title,s.category+" · "+s.level),c=s.content||{};el.append(node("p","muted",c.goal||"Practise this situation."));(c.dialogue||[]).forEach(line=>{const row=node("div","scenario-line");row.append(node("strong","",line.speaker),node("p","",line.text),node("small","",line.translation||""));const b=node("button","audio-button","▶ Listen");b.addEventListener("click",()=>speak(line.text,targetCode()));row.append(b);el.append(row)});const box=node("section","feature-detail-panel");box.append(node("h3","","Useful phrases"));(c.phrases||[]).forEach(p=>box.append(node("p","",p.term+" — "+p.meaning)));el.append(box,node("p","",c.task||"Try using these phrases in your own response."));const prompt=node("label","feature-detail-panel","Your turn");const answer=node("textarea","scenario-response");answer.placeholder="Write what you would say in this situation…";prompt.append(answer);const check=node("button","primary","Check my practice");check.addEventListener("click",()=>{const words=answer.value.trim().split(/\\s+/).filter(Boolean);showToast(words.length>=5?"Nice practice. Compare your answer with the useful phrases above.":"Try writing a little more so you can practise a complete response.")});prompt.append(check);el.append(prompt)}
function showWord(w){const el=featureDetail("Word of the day","DAILY VOCABULARY");el.append(node("h2","",w.term),node("p","", "Pronunciation: "+w.pronunciation),node("p","",w.meaning));(w.examples||[]).forEach(x=>{el.append(node("p","",x.target),node("small","muted",x.translation));const b=node("button","audio-button","▶ Listen");b.addEventListener("click",()=>speak(x.target,targetCode()));el.append(b)});(w.quiz||[]).forEach(q=>{el.append(node("h3","",q.prompt));q.options.forEach((o,i)=>{const b=node("button","quiz-option",o);b.addEventListener("click",()=>{showToast(i===q.answer?"Correct!":"Not quite. Read the meaning again.");b.disabled=true});el.append(b)})})}
function showStory(s){const el=featureDetail(s.title,"STORY · "+s.cefr_level);el.append(node("p","reading-text",s.story_text));const box=node("section","feature-detail-panel");box.append(node("h3","","Story vocabulary"));(s.glossary||[]).forEach(v=>box.append(node("p","",v.term+" — "+v.meaning)));el.append(box);(s.questions||[]).forEach(q=>{el.append(node("h3","",q.prompt));q.options.forEach((o,i)=>{const b=node("button","quiz-option",o);b.addEventListener("click",()=>showToast(i===q.answer?"Correct — well read!":"Try reading the story once more."));el.append(b)})})}
function showCulture(c){const el=featureDetail(c.title,"CULTURE · "+c.region);el.append(node("p","reading-text",c.content?.explanation||""));(c.content?.examples||[]).forEach(x=>el.append(node("p","",x.target),node("small","muted",x.translation)));const note=node("div","feature-detail-panel");note.append(node("strong","","Remember"),node("p","",c.content?.note||"Regional usage varies."));el.append(note)}
function startPlacement(){
 const qs=state.features.placement||[];if(!qs.length){showToast("Placement questions are being prepared for this language.");return}
 const el=featureDetail("Find your starting level","PLACEMENT CHECK"),answers=[];let n=0;
 function step(){el.querySelectorAll(".placement-question").forEach(x=>x.remove());if(n>=qs.length){const score=answers.filter(a=>a.correct).length,a1=qs.filter(q=>q.cefr_level==="A1"),a2=qs.filter(q=>q.cefr_level==="A2"),b1=qs.filter(q=>q.cefr_level==="B1"),passedA1=a1.length>0&&answers.filter(a=>a.correct&&a.level==="A1").length>=Math.ceil(a1.length*.7),passedA2=passedA1&&a2.length>0&&answers.filter(a=>a.correct&&a.level==="A2").length>=Math.ceil(a2.length*.7),passedB1=passedA2&&b1.length>0&&answers.filter(a=>a.correct&&a.level==="B1").length>=Math.ceil(b1.length*.7),level=passedB1?"B1":passedA2?"A2":"A1";el.append(node("h3","", "Suggested starting point: "+level),node("p","",score+" of "+qs.length+" correct. This is an informal guide, and future lessons can refine it."));if(state.user&&state.client)state.client.from("learning_placement_results").upsert({user_id:state.user.id,language_code:targetCode(),assessed_level:level,score,total_questions:qs.length,answers}).then(r=>{if(r.error)console.warn(r.error)});return}
 const q=qs[n],box=node("section","placement-question feature-detail-panel");box.append(node("small","eyebrow",q.cefr_level+" · "+(n+1)+" OF "+qs.length),node("h3","",q.prompt));q.options.forEach((o,i)=>{const b=node("button","quiz-option",o);b.addEventListener("click",()=>{answers.push({id:q.id,level:q.cefr_level,correct:i===q.correct_index,selected:i});n++;step()});box.append(b)});el.append(box)}
 step()
}
function startVocabularyReview(){
 const due=(state.features.reviews||[]).filter(r=>new Date(r.due_at)<=new Date());
 if(!due.length){showToast("No words are due. Save vocabulary from a lesson to build your review deck.");return}
 const el=featureDetail("Vocabulary review","SPACED REPETITION");
 let i=0;
 function step(){
  el.querySelectorAll(".review-current").forEach(x=>x.remove());
  if(i>=due.length){el.append(node("p","","Review complete. Well done!"));return}
  const w=due[i],box=node("section","feature-detail-panel review-current");
  box.append(node("h3","",w.term),node("p","",w.meaning));
  if(w.example)box.append(node("small","muted",w.example));
  box.append(node("p","muted","How well did you remember it?"));
  const grades=[["Again",1],["Hard",2],["Good",3],["Easy",4]];
  grades.forEach(([label,grade])=>{
   const button=node("button","secondary",label);
   button.addEventListener("click",async()=>{
    let days=1;
    if(grade===2)days=2;
    if(grade===3)days=Math.max(3,(w.interval_days||0)*2);
    if(grade===4)days=Math.max(7,(w.interval_days||0)*3);
    const reps=grade===1?0:(w.repetitions||0)+1;
    const ease=Math.max(1.3,(w.ease_factor||2.5)+(grade===4?0.15:grade===2?-0.15:0));
    const patch={interval_days:days,repetitions:reps,ease_factor:ease,last_grade:label.toLowerCase(),due_at:new Date(Date.now()+days*86400000).toISOString(),updated_at:new Date().toISOString()};
    if(state.user&&state.client){
     const result=await state.client.from("learning_vocabulary_reviews").update(patch).eq("id",w.id).eq("user_id",state.user.id);
     if(result.error)console.warn("Spaced repetition update:",result.error);
    }
    Object.assign(w,patch);i++;step();
   });
   box.append(button);
  });
  el.append(box);
 }
 step();
}
function showStudyPlan(){const el=featureDetail("Your personal study plan","RECOMMENDED NEXT STEPS"),course=courseForLanguage(),ls=lessonsForCourse(course),next=ls.find(l=>!completed(l.id)),mistakes=state.features.cloudMistakes||[],due=(state.features.reviews||[]).filter(r=>new Date(r.due_at)<=new Date()),tasks=[];if(next)tasks.push("Continue with: "+next.title);if(mistakes.length)tasks.push("Revisit "+mistakes.length+" questions in your mistake notebook.");if(due.length)tasks.push("Review "+due.length+" vocabulary items due today.");if(!tasks.length)tasks.push("Try a real-life scenario, read a story or take a mixed quiz.");tasks.forEach((t,i)=>{const row=node("div","study-plan-task");row.append(node("strong","",String(i+1).padStart(2,"0")),node("p","",t));el.append(row)})}
async function issueCertificate(course){const code="LEN-"+course.language_code.toUpperCase()+"-"+crypto.randomUUID().slice(0,8).toUpperCase();let record={certificate_code:code,issued_at:new Date().toISOString()};if(state.user&&state.client){const r=await state.client.from("learning_certificates").upsert({user_id:state.user.id,course_id:course.id,certificate_code:code},{onConflict:"user_id,course_id"}).select().single();if(r.error){showToast("Could not save the certificate.");return}record=r.data}const el=featureDetail("Certificate of completion","LENLANG · COURSE RECOGNITION");el.classList.add("certificate-print");el.append(node("h2","",course.title),node("p","",course.language_name+" · "+course.cefr_level),node("p","", "Completed "+new Date(record.issued_at).toLocaleDateString()),node("p","", "Certificate code: "+record.certificate_code),node("p","certificate-disclaimer","This recognises completion of a Lenlang learning course. It is not an official language qualification or accredited examination result."));const b=node("button","primary","Print certificate");b.addEventListener("click",()=>window.print());el.append(b)}

function renderLearningStats(){
 const course=courseForLanguage(),courseLessons=lessonsForCourse(course),total=courseLessons.length,done=courseLessons.filter(l=>completed(l.id)).length;
 if($("learnCompleted"))$("learnCompleted").textContent=done;
 if($("learnTotal"))$("learnTotal").textContent=total;
 if($("learnQuizCount"))$("learnQuizCount").textContent=state.attempts.length;
 if($("progressLessonsCompleted"))$("progressLessonsCompleted").textContent=done;
 if($("progressLessonsTotal"))$("progressLessonsTotal").textContent=total;
 if($("progressQuizCount"))$("progressQuizCount").textContent=state.attempts.length;
}
document.addEventListener("DOMContentLoaded",init);
})();