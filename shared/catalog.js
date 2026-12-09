/**
 * Shared catalogue used by both the server and the browser.
 * `demo: true` means the built-in demo conversation engine has scripts for the
 * language. Languages without demo scripts are selectable but are clearly
 * marked as needing a configured voice provider.
 */

export const LANGUAGES = [
  { code: 'es', name: 'Spanish', nativeName: 'Español', emoji: '🇪🇸', speechCode: 'es-ES', demo: true },
  { code: 'fr', name: 'French', nativeName: 'Français', emoji: '🇫🇷', speechCode: 'fr-FR', demo: true },
  { code: 'de', name: 'German', nativeName: 'Deutsch', emoji: '🇩🇪', speechCode: 'de-DE', demo: true },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', emoji: '🇮🇹', speechCode: 'it-IT', demo: true },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', emoji: '🇵🇹', speechCode: 'pt-PT', demo: true },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', emoji: '🇯🇵', speechCode: 'ja-JP', demo: true },
  { code: 'en', name: 'English', nativeName: 'English', emoji: '🇬🇧', speechCode: 'en-GB', demo: true },
  { code: 'ko', name: 'Korean', nativeName: '한국어', emoji: '🇰🇷', speechCode: 'ko-KR', demo: false },
  { code: 'zh', name: 'Mandarin Chinese', nativeName: '中文', emoji: '🇨🇳', speechCode: 'zh-CN', demo: false },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', emoji: '🇷🇺', speechCode: 'ru-RU', demo: false },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', emoji: '🇸🇦', speechCode: 'ar-SA', demo: false },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', emoji: '🇹🇷', speechCode: 'tr-TR', demo: false },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', emoji: '🇳🇱', speechCode: 'nl-NL', demo: false },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', emoji: '🇮🇳', speechCode: 'hi-IN', demo: false },
];

export const EXPLANATION_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
];

export const LEVELS = [
  { id: 'complete-beginner', label: 'Complete beginner', cefr: 'A0', blurb: 'First words and simple phrases.' },
  { id: 'beginner', label: 'Beginner', cefr: 'A1', blurb: 'Short sentences about familiar things.' },
  { id: 'elementary', label: 'Elementary', cefr: 'A2', blurb: 'Everyday situations and simple opinions.' },
  { id: 'intermediate', label: 'Intermediate', cefr: 'B1', blurb: 'Longer turns, stories and preferences.' },
  { id: 'upper-intermediate', label: 'Upper intermediate', cefr: 'B2', blurb: 'Nuance, debate and abstract topics.' },
  { id: 'advanced', label: 'Advanced', cefr: 'C1', blurb: 'Fluent, idiomatic and precise speech.' },
];

export const GOALS = [
  { id: 'everyday', label: 'Everyday conversation', emoji: '💬', blurb: 'Small talk that feels natural.' },
  { id: 'travel', label: 'Travel', emoji: '🧭', blurb: 'Getting around, ordering, asking.' },
  { id: 'education', label: 'Education', emoji: '🎓', blurb: 'Study, explain and discuss ideas.' },
  { id: 'work', label: 'Work', emoji: '💼', blurb: 'Meetings, updates and colleagues.' },
  { id: 'social', label: 'Social conversations', emoji: '🎉', blurb: 'Meeting people, plans, stories.' },
  { id: 'interviews', label: 'Interviews', emoji: '🗂️', blurb: 'Presenting yourself clearly.' },
  { id: 'pronunciation', label: 'Pronunciation', emoji: '🔊', blurb: 'Clear sounds and rhythm.' },
  { id: 'fluency', label: 'General fluency', emoji: '🚀', blurb: 'Speak more, hesitate less.' },
];

export const PERSONALITIES = [
  {
    id: 'funny',
    name: 'Funny companion',
    emoji: '😄',
    tagline: 'Playful, light and always up for a joke.',
    description:
      'Uses appropriate humour, gentle wordplay and silly scenarios to keep the conversation moving. Still corrects you kindly.',
    example: '"You ordered a coffee and got a small volcano. What do you do next?"',
  },
  {
    id: 'friendly',
    name: 'Friendly companion',
    emoji: '🌤️',
    tagline: 'Warm, patient and encouraging.',
    description:
      'Waits for you, celebrates small wins and keeps sentences short enough to follow even on a shaky day.',
    example: '"That was a lovely sentence. Tell me one more thing about your day?"',
  },
  {
    id: 'curious',
    name: 'Curious companion',
    emoji: '🔭',
    tagline: 'Asks the follow-up question you did not expect.',
    description:
      'Explores your opinions and stories with real follow-up questions, so you end up speaking far more than you planned.',
    example: '"Interesting — why do you think that habit stuck with you?"',
  },
  {
    id: 'coach',
    name: 'Confident coach',
    emoji: '🎯',
    tagline: 'Structured practice that builds confidence.',
    description:
      'Keeps the session focused on your goal, nudges you to try harder structures and tracks what you improved.',
    example: '"Try that again, but in the past tense. You have the words already."',
  },
];

export const CORRECTION_PREFERENCES = [
  {
    id: 'gentle',
    label: 'Gentle corrections',
    blurb: 'A short note after each turn, never during it.',
  },
  {
    id: 'important',
    label: 'Important corrections during the conversation',
    blurb: 'Only corrections that block meaning, flagged immediately.',
  },
  {
    id: 'afterwards',
    label: 'Conversation first, feedback afterwards',
    blurb: 'Nothing interrupts the flow; a full report at the end.',
  },
];

export const LANGUAGE_BY_CODE = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));
export const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
export const GOAL_BY_ID = Object.fromEntries(GOALS.map((g) => [g.id, g]));
export const PERSONALITY_BY_ID = Object.fromEntries(PERSONALITIES.map((p) => [p.id, p]));

export function isDemoLanguage(code) {
  return Boolean(LANGUAGE_BY_CODE[code]?.demo);
}
