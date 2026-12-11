
create table if not exists public.learning_scenarios (
 id text primary key, language_code text not null, category text not null,
 title text not null, level text not null, estimated_minutes integer not null default 8,
 content jsonb not null default '{}'::jsonb, is_published boolean not null default true
);
create table if not exists public.learning_words_of_day (
 id text primary key, language_code text not null, publish_date date not null,
 term text not null, pronunciation text not null, meaning text not null,
 examples jsonb not null default '[]'::jsonb, quiz jsonb not null default '[]'::jsonb,
 unique(language_code,publish_date)
);
create table if not exists public.learning_stories (
 id text primary key, language_code text not null, title text not null,
 cefr_level text not null, story_text text not null, glossary jsonb not null default '[]'::jsonb,
 questions jsonb not null default '[]'::jsonb, is_published boolean not null default true
);
create table if not exists public.learning_culture_lessons (
 id text primary key, language_code text not null, region text not null,
 title text not null, level text not null, content jsonb not null default '{}'::jsonb,
 is_published boolean not null default true
);
create table if not exists public.learning_daily_challenges (
 id text primary key, language_code text not null, challenge_date date not null,
 title text not null, instructions text not null, reward_points integer not null default 10,
 unique(language_code,challenge_date)
);
create table if not exists public.learning_placement_questions (
 id text primary key, language_code text not null, cefr_level text not null,
 prompt text not null, options jsonb not null, correct_index integer not null,
 explanation text not null, sort_order integer not null default 0
);
create table if not exists public.learning_placement_results (
 user_id uuid primary key references auth.users(id) on delete cascade,
 language_code text not null, assessed_level text not null,
 score integer not null, total_questions integer not null,
 answers jsonb not null default '[]'::jsonb, assessed_at timestamptz not null default now()
);
create table if not exists public.learning_vocabulary_reviews (
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null default gen_random_uuid(), language_code text not null,
 term text not null, meaning text not null, example text,
 interval_days integer not null default 0, ease_factor numeric not null default 2.5,
 repetitions integer not null default 0, due_at timestamptz not null default now(),
 last_grade text, updated_at timestamptz not null default now(),
 primary key(user_id,id), unique(user_id,language_code,term)
);
create table if not exists public.learning_mistakes (
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null default gen_random_uuid(), language_code text not null,
 question_key text not null, question_data jsonb not null,
 explanation text, repetitions integer not null default 0,
 due_at timestamptz not null default now(), last_reviewed_at timestamptz,
 resolved boolean not null default false, created_at timestamptz not null default now(),
 primary key(user_id,id), unique(user_id,question_key)
);
create table if not exists public.learning_certificates (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 course_id text not null references public.learning_courses(id) on delete cascade,
 certificate_code text not null unique, issued_at timestamptz not null default now(),
 unique(user_id,course_id)
);
create index if not exists learning_scenarios_language_idx on public.learning_scenarios(language_code,is_published);
create index if not exists learning_stories_language_level_idx on public.learning_stories(language_code,cefr_level);
create index if not exists learning_culture_language_idx on public.learning_culture_lessons(language_code,is_published);
create index if not exists learning_reviews_due_idx on public.learning_vocabulary_reviews(user_id,due_at);
create index if not exists learning_mistakes_due_idx on public.learning_mistakes(user_id,due_at) where not resolved;
alter table public.learning_scenarios enable row level security;
alter table public.learning_words_of_day enable row level security;
alter table public.learning_stories enable row level security;
alter table public.learning_culture_lessons enable row level security;
alter table public.learning_daily_challenges enable row level security;
alter table public.learning_placement_questions enable row level security;
alter table public.learning_placement_results enable row level security;
alter table public.learning_vocabulary_reviews enable row level security;
alter table public.learning_mistakes enable row level security;
alter table public.learning_certificates enable row level security;
drop policy if exists learning_scenarios_public_read on public.learning_scenarios;
create policy learning_scenarios_public_read on public.learning_scenarios for select to anon,authenticated using(is_published);
drop policy if exists learning_words_public_read on public.learning_words_of_day;
create policy learning_words_public_read on public.learning_words_of_day for select to anon,authenticated using(true);
drop policy if exists learning_stories_public_read on public.learning_stories;
create policy learning_stories_public_read on public.learning_stories for select to anon,authenticated using(is_published);
drop policy if exists learning_culture_public_read on public.learning_culture_lessons;
create policy learning_culture_public_read on public.learning_culture_lessons for select to anon,authenticated using(is_published);
drop policy if exists learning_challenges_public_read on public.learning_daily_challenges;
create policy learning_challenges_public_read on public.learning_daily_challenges for select to anon,authenticated using(true);
drop policy if exists learning_placement_public_read on public.learning_placement_questions;
create policy learning_placement_public_read on public.learning_placement_questions for select to anon,authenticated using(true);
drop policy if exists learning_placement_own_read on public.learning_placement_results;
create policy learning_placement_own_read on public.learning_placement_results for select to authenticated using((select auth.uid())=user_id);
drop policy if exists learning_placement_own_write on public.learning_placement_results;
create policy learning_placement_own_write on public.learning_placement_results for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists learning_reviews_own on public.learning_vocabulary_reviews;
create policy learning_reviews_own on public.learning_vocabulary_reviews for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists learning_mistakes_own on public.learning_mistakes;
create policy learning_mistakes_own on public.learning_mistakes for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists learning_certificates_own_read on public.learning_certificates;
create policy learning_certificates_own_read on public.learning_certificates for select to authenticated using((select auth.uid())=user_id);
grant select on public.learning_scenarios,public.learning_words_of_day,public.learning_stories,public.learning_culture_lessons,public.learning_daily_challenges,public.learning_placement_questions to anon,authenticated;
grant select,insert,update,delete on public.learning_placement_results,public.learning_vocabulary_reviews,public.learning_mistakes to authenticated;
grant select,insert on public.learning_certificates to authenticated;

insert into public.learning_scenarios(id,language_code,category,title,level,content) values
('fr-food-a1','fr','Food & dining','Order at a café','A1','{"goal":"Order a drink and a snack politely.","dialogue":[{"speaker":"Server","text":"Bonjour ! Vous désirez ?","translation":"Hello! What would you like?"},{"speaker":"You","text":"Un café et un croissant, s’il vous plaît.","translation":"A coffee and a croissant, please."},{"speaker":"Server","text":"Voilà. Autre chose ?","translation":"Here you are. Anything else?"},{"speaker":"You","text":"Non, merci. C’est tout.","translation":"No, thank you. That is all."}],"phrases":[{"term":"Je voudrais…","meaning":"I would like…"},{"term":"L’addition, s’il vous plaît.","meaning":"The bill, please."}],"task":"Choose a drink, order a snack and ask for the bill."}'::jsonb),
('fr-travel-a1','fr','Travel','Ask for directions','A1','{"goal":"Ask where a place is and understand a simple direction.","dialogue":[{"speaker":"You","text":"Excusez-moi, où est la gare ?","translation":"Excuse me, where is the station?"},{"speaker":"Local","text":"Continuez tout droit, puis tournez à gauche.","translation":"Go straight ahead, then turn left."}],"phrases":[{"term":"Où se trouve… ?","meaning":"Where is…?"},{"term":"à droite / à gauche","meaning":"to the right / to the left"}],"task":"Ask for the station and repeat the directions."}'::jsonb),
('fr-friends-a1','fr','Social life','Make a new friend','A1','{"goal":"Introduce yourself and ask friendly questions.","dialogue":[{"speaker":"You","text":"Salut ! Je m’appelle Alex. Et toi ?","translation":"Hi! My name is Alex. And you?"},{"speaker":"New friend","text":"Moi, c’est Camille. Enchanté !","translation":"I’m Camille. Nice to meet you!"}],"phrases":[{"term":"Tu viens d’où ?","meaning":"Where are you from?"},{"term":"Qu’est-ce que tu aimes faire ?","meaning":"What do you like doing?"}],"task":"Introduce yourself and ask two friendly questions."}'::jsonb),
('fr-interview-a2','fr','Work & careers','A first job interview','A2','{"goal":"Introduce your experience and explain your strengths.","dialogue":[{"speaker":"Interviewer","text":"Parlez-moi de vous.","translation":"Tell me about yourself."},{"speaker":"You","text":"Je suis étudiant et je suis organisé. J’aime travailler en équipe.","translation":"I am a student and I am organised. I enjoy teamwork."}],"phrases":[{"term":"Mes points forts sont…","meaning":"My strengths are…"},{"term":"J’ai de l’expérience en…","meaning":"I have experience in…"}],"task":"Give a short introduction and describe two strengths."}'::jsonb),
('fr-school-a1','fr','School','Talk about your classes','A1','{"goal":"Say what you study and ask about classes.","dialogue":[{"speaker":"You","text":"J’étudie les langues et les sciences.","translation":"I study languages and sciences."},{"speaker":"Classmate","text":"Quel cours préfères-tu ?","translation":"Which subject do you prefer?"}],"phrases":[{"term":"Mon cours préféré…","meaning":"My favourite subject…"},{"term":"Je ne comprends pas encore.","meaning":"I do not understand yet."}],"task":"Name two subjects and ask a classmate about theirs."}'::jsonb),
('fr-business-b1','fr','Business','Arrange a professional meeting','B1','{"goal":"Suggest a meeting time and confirm next steps politely.","dialogue":[{"speaker":"Colleague","text":"Seriez-vous disponible mardi matin ?","translation":"Would you be available Tuesday morning?"},{"speaker":"You","text":"Oui, mardi à dix heures me conviendrait.","translation":"Yes, Tuesday at ten would suit me."}],"phrases":[{"term":"Je vous propose…","meaning":"I suggest…"},{"term":"Pourriez-vous confirmer ?","meaning":"Could you confirm?"}],"task":"Propose a time, politely disagree and confirm an action."}'::jsonb)
on conflict(id) do update set content=excluded.content,title=excluded.title;
insert into public.learning_words_of_day(id,language_code,publish_date,term,pronunciation,meaning,examples,quiz) values
('fr-wod-2026-12-11','fr','2026-12-11','débrouillard','day-broo-yar','resourceful; good at finding practical solutions','[{"target":"Elle est très débrouillarde.","translation":"She is very resourceful."},{"target":"Il faut être débrouillard.","translation":"You have to be resourceful."}]'::jsonb,'[{"prompt":"What does débrouillard mean?","options":["Resourceful","Sleepy","Expensive"],"answer":0}]'::jsonb),
('es-wod-2026-12-11','es','2026-12-11','aprovechar','ah-proh-veh-CHAR','to make the most of; to take advantage of','[{"target":"Quiero aprovechar el tiempo.","translation":"I want to make the most of the time."}]'::jsonb,'[{"prompt":"What does aprovechar mean?","options":["To make the most of","To forget","To arrive"],"answer":0}]'::jsonb)
on conflict(language_code,publish_date) do update set term=excluded.term,pronunciation=excluded.pronunciation,meaning=excluded.meaning,examples=excluded.examples,quiz=excluded.quiz;
insert into public.learning_stories(id,language_code,title,cefr_level,story_text,glossary,questions) values
('fr-story-a1-1','fr','Le sac oublié','A1','Lina arrive à la gare. Elle cherche son sac. Un homme dit : « Votre sac est ici ! » Lina sourit et dit : « Merci beaucoup ! »','[{"term":"gare","meaning":"station"},{"term":"chercher","meaning":"to look for"},{"term":"oublié","meaning":"forgotten"}]'::jsonb,'[{"prompt":"Where is Lina?","options":["At the station","At school","At home"],"answer":0}]'::jsonb),
('fr-story-a2-1','fr','Une invitation inattendue','A2','Après les cours, Malik reçoit un message de son amie. Elle l’invite à découvrir un petit marché du quartier. Malik hésite, car il a beaucoup de travail, mais il décide finalement de venir. Sur place, ils goûtent des spécialités et discutent avec les commerçants.','[{"term":"inattendue","meaning":"unexpected"},{"term":"hésiter","meaning":"to hesitate"},{"term":"quartier","meaning":"neighbourhood"},{"term":"commerçants","meaning":"shopkeepers"}]'::jsonb,'[{"prompt":"Why does Malik hesitate?","options":["He has a lot of work","He is lost","He dislikes markets"],"answer":0}]'::jsonb),
('es-story-a1-1','es','Un día en el parque','A1','Sofía va al parque. Ve a un perro pequeño. El perro juega con una pelota. Sofía sonríe y saluda a su dueño.','[{"term":"parque","meaning":"park"},{"term":"perro","meaning":"dog"},{"term":"dueño","meaning":"owner"}]'::jsonb,'[{"prompt":"Where does Sofía go?","options":["To the park","To the station","To school"],"answer":0}]'::jsonb)
on conflict(id) do update set story_text=excluded.story_text,glossary=excluded.glossary,questions=excluded.questions;
insert into public.learning_culture_lessons(id,language_code,region,title,level,content) values
('fr-culture-france','fr','France','Tu and vous: choosing the right you','A1','{"explanation":"French has two common ways to say you. Tu is informal and is often used with friends, family and children. Vous is used for politeness, professional settings, people you do not know well, and also for more than one person.","examples":[{"target":"Comment tu t’appelles ?","translation":"What is your name? (informal)"},{"target":"Comment vous appelez-vous ?","translation":"What is your name? (polite/formal)"}],"note":"Usage varies by relationship, age, workplace and region. When unsure in a formal situation, vous is a safer starting point."}'::jsonb),
('fr-culture-quebec','fr','Québec','Everyday French in Québec','B1','{"explanation":"French varies across regions. In Québec, you may hear words and pronunciation patterns that differ from France. For example, dépanneur commonly refers to a convenience store.","examples":[{"target":"Je vais au dépanneur.","translation":"I am going to the convenience store."}],"note":"Regional vocabulary is not incorrect French; it reflects local usage."}'::jsonb),
('es-culture-spain','es','Spain','Greetings and personal space','A1','{"explanation":"Greeting customs vary across Spanish-speaking regions, families and situations. In Spain, close friends may greet with cheek kisses, while a handshake or verbal greeting may be more appropriate in formal or unfamiliar settings.","examples":[{"target":"¡Encantado de conocerte!","translation":"Nice to meet you!"}],"note":"Do not assume one greeting custom applies across every Spanish-speaking country."}'::jsonb)
on conflict(id) do update set content=excluded.content;
insert into public.learning_daily_challenges(id,language_code,challenge_date,title,instructions,reward_points) values
('fr-challenge-2026-12-11','fr','2026-12-11','The three-sentence introduction','Introduce yourself in French using your name, where you are from and one thing you enjoy.',15),
('es-challenge-2026-12-11','es','2026-12-11','Your mini introduction','Introduce yourself in Spanish using your name, where you are from and one thing you enjoy.',15)
on conflict(language_code,challenge_date) do update set title=excluded.title,instructions=excluded.instructions;
insert into public.learning_placement_questions(id,language_code,cefr_level,prompt,options,correct_index,explanation,sort_order) values
('fr-place-a1-1','fr','A1','Choose the French word for hello.','["Bonjour","Merci","Bonsoir"]'::jsonb,0,'Bonjour is a common greeting meaning hello or good morning.',1),
('fr-place-a1-2','fr','A1','What does « Je m’appelle Sara » mean?','["I am hungry","My name is Sara","I live in Sara"]'::jsonb,1,'Je m’appelle means my name is.',2),
('fr-place-a2-1','fr','A2','Choose the correct completion: « Hier, je ___ au marché. »','["vais","suis allé(e)","irai"]'::jsonb,1,'For a completed action in the past, the passé composé is appropriate.',3),
('fr-place-b1-1','fr','B1','What does « pourtant » usually mean?','["However / yet","Tomorrow","Perhaps"]'::jsonb,0,'Pourtant expresses contrast, often meaning however or yet.',4),
('es-place-a1-1','es','A1','Choose the Spanish word for thank you.','["Hola","Gracias","Adiós"]'::jsonb,1,'Gracias means thank you.',1),
('es-place-a1-2','es','A1','What does « Me llamo Ana » mean?','["My name is Ana","I see Ana","I like Ana"]'::jsonb,0,'Me llamo means my name is.',2),
('es-place-a2-1','es','A2','Complete: « Ayer ___ al cine. »','["voy","fui","iré"]'::jsonb,1,'Fui is the preterite form of ir for I went.',3),
('es-place-b1-1','es','B1','What does « aunque » mean?','["Although","Because","Before"]'::jsonb,0,'Aunque means although or even though.',4)
on conflict(id) do update set prompt=excluded.prompt,options=excluded.options,correct_index=excluded.correct_index,explanation=excluded.explanation;
