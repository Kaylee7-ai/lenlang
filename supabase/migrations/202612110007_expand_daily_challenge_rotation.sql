alter table public.learning_challenge_completions add column if not exists challenge_date date not null default current_date;
alter table public.learning_challenge_completions drop constraint if exists learning_challenge_completions_pkey;
alter table public.learning_challenge_completions add constraint learning_challenge_completions_pkey primary key(user_id,challenge_id,challenge_date);
insert into public.learning_daily_challenges(id,language_code,challenge_date,title,instructions,reward_points) values
('fr-daily-2026-12-11','fr','2026-12-11','Présente ton quartier','Describe your neighbourhood in three French sentences.',15),
('fr-daily-2026-12-12','fr','2026-12-12','Le défi du café','Order a drink and ask how much it costs in French.',15),
('fr-daily-2026-12-13','fr','2026-12-13','Une nouvelle rencontre','Introduce yourself and ask someone two friendly questions.',15),
('fr-daily-2026-12-14','fr','2026-12-14','Demande ton chemin','Ask for directions to a station and repeat the directions you hear.',15),
('fr-daily-2026-12-15','fr','2026-12-15','Parle de tes études','Name two subjects and explain which one you prefer.',15),
('fr-daily-2026-12-16','fr','2026-12-16','Entretien express','Give a short interview introduction and mention two strengths.',15),
('fr-daily-2026-12-17','fr','2026-12-17','Mini réunion','Suggest a meeting time and confirm the next step politely.',15),
('es-daily-2026-12-11','es','2026-12-11','Describe tu barrio','Describe your neighbourhood in three Spanish sentences.',15),
('es-daily-2026-12-12','es','2026-12-12','En la cafetería','Order a drink and ask how much it costs in Spanish.',15),
('es-daily-2026-12-13','es','2026-12-13','Una nueva amistad','Introduce yourself and ask someone two friendly questions.',15),
('es-daily-2026-12-14','es','2026-12-14','Pregunta el camino','Ask for directions to a station and repeat the directions you hear.',15),
('es-daily-2026-12-15','es','2026-12-15','Habla de tus estudios','Name two subjects and explain which one you prefer.',15),
('es-daily-2026-12-16','es','2026-12-16','Entrevista rápida','Give a short interview introduction and mention two strengths.',15),
('es-daily-2026-12-17','es','2026-12-17','Una pequeña reunión','Suggest a meeting time and confirm the next step politely.',15)
on conflict(language_code,challenge_date) do update set title=excluded.title,instructions=excluded.instructions,reward_points=excluded.reward_points;