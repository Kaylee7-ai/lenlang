import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { apiGet, apiPost, formatClock, formatDuration } from '../api.js';
import { Orb } from '../components/Orb.jsx';
import { Badge, Icon, Spinner } from '../components/ui.jsx';

const SPEECH_LOCALE = {
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  pt: 'pt-PT',
  en: 'en-GB',
  nl: 'nl-NL',
  sv: 'sv-SE',
  pl: 'pl-PL',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  hi: 'hi-IN',
  ar: 'ar-SA',
  tr: 'tr-TR',
  ru: 'ru-RU',
  el: 'el-GR',
  vi: 'vi-VN',
  th: 'th-TH',
  id: 'id-ID',
  uk: 'uk-UA',
  cs: 'cs-CZ',
  da: 'da-DK',
  fi: 'fi-FI',
  no: 'nb-NO',
  ro: 'ro-RO',
  hu: 'hu-HU',
};

const SpeechRecognitionCtor =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

function speak(text, language, { rate = 1 } = {}) {
  return new Promise((resolve) => {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) {
      resolve('unsupported');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LOCALE[language] ?? 'en-US';
    utterance.rate = rate;
    let settled = false;
    const finish = (reason) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(reason);
    };
    // Some engines never fire `onend` (and headless browsers never speak), so a
    // length-based ceiling keeps the turn-taking loop moving either way.
    const timer = window.setTimeout(() => finish('timeout'), Math.min(22000, 1400 + text.length * 62));
    utterance.onend = () => finish('ended');
    utterance.onerror = () => finish('error');
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch {
      finish('error');
    }
  });
}

export default function Conversation() {
  const { profile, user, voice, refreshSession } = useAuth();
  const [params] = useSearchParams();
  const suggestedTopic = params.get('topic');

  const [state, setState] = useState('idle');
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [errorHint, setErrorHint] = useState('');
  const [micState, setMicState] = useState('off');
  const [messages, setMessages] = useState([]);
  const [interim, setInterim] = useState('');
  const [corrections, setCorrections] = useState([]);
  const [showTranscript, setShowTranscript] = useState(true);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [summary, setSummary] = useState(null);
  const [typed, setTyped] = useState('');
  const [textFallback, setTextFallback] = useState(!SpeechRecognitionCtor);
  const textFallbackRef = useRef(textFallback);
  const [notice, setNotice] = useState('');
  const [savedWords, setSavedWords] = useState([]);

  const recognitionRef = useRef(null);
  const sessionRef = useRef(null);
  const stateRef = useRef('idle');
  const pausedRef = useRef(false);
  const mutedRef = useRef(false);
  const mountedRef = useRef(true);
  const transcriptEndRef = useRef(null);

  const setPhase = useCallback((next) => {
    stateRef.current = next;
    if (mountedRef.current) setState(next);
  }, []);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    textFallbackRef.current = textFallback;
  }, [textFallback]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      try {
        recognitionRef.current?.abort();
      } catch {
        /* ignore */
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (!session || ['idle', 'ended'].includes(state)) return undefined;
    const timer = window.setInterval(() => {
      const startedAt = new Date(session.startedAt ?? Date.now()).getTime();
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(seconds);
      if (seconds >= session.limitSeconds) {
        endSession('limit');
      }
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, state]);

  useEffect(() => {
    if (transcriptEndRef.current) transcriptEndRef.current.scrollTop = transcriptEndRef.current.scrollHeight;
  }, [messages, interim]);

  const language = session?.targetLanguage ?? profile?.targetLanguage ?? 'es';
  const topicLabel = session?.topicLabel ?? suggestedTopic ?? 'Getting started';

  /* ------------------------------------------------------------ recognition */

  const stopRecognition = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      recognition.onend = null;
      recognition.stop();
    } catch {
      /* ignore */
    }
    recognitionRef.current = null;
  }, []);

  const sendUtterance = useCallback(
    async (text, intent = 'talk') => {
      const active = sessionRef.current;
      if (!active) return;
      if (!text && intent === 'talk') {
        setPhase('listening');
        return;
      }
      setPhase('processing');
      setInterim('');
      if (text && intent === 'talk') {
        setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text, at: Date.now() }]);
      }
      try {
        const data = await apiPost('/voice/turn', { conversationId: active.conversationId, text, intent });
        if (!mountedRef.current) return;
        const reply = data.reply;
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'ai',
            text: reply.text,
            translation: reply.translation,
            topic: reply.topicLabel,
            at: Date.now(),
          },
        ]);
        if (data.correction) setCorrections((prev) => [data.correction, ...prev]);
        setSession((prev) => (prev ? { ...prev, topicLabel: reply.topicLabel ?? prev.topicLabel } : prev));

        setPhase('ai-speaking');
        const outcome = await speak(reply.text, language, { rate: reply.slow ? 0.75 : 1 });
        if (!mountedRef.current) return;
        if (outcome === 'unsupported') setTextFallback(true);
        if (pausedRef.current) {
          setPhase('paused');
          return;
        }
        setPhase('listening');
        if (!mutedRef.current && !textFallbackRef.current) startListening();
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err.message);
        setErrorHint(err.data?.message && err.data.message !== err.message ? err.data.message : '');
        setPhase('error');
        setMicState('error');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, setPhase],
  );

  const startListening = useCallback(() => {
    if (!SpeechRecognitionCtor) {
      setTextFallback(true);
      setPhase('listening');
      return;
    }
    if (mutedRef.current || pausedRef.current) return;
    if (recognitionRef.current) return;
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = SPEECH_LOCALE[language] ?? 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setMicState('active');
      if (!['processing', 'ai-speaking'].includes(stateRef.current)) setPhase('listening');
    };
    recognition.onresult = (event) => {
      let finalText = '';
      let partial = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalText += result[0].transcript;
        else partial += result[0].transcript;
      }
      if (partial) {
        setInterim(partial);
        if (stateRef.current !== 'user-speaking') setPhase('user-speaking');
      }
      if (finalText.trim()) {
        setInterim('');
        stopRecognition();
        sendUtterance(finalText.trim());
      }
    };
    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicState('denied');
        setError('Microphone access was blocked.');
        setErrorHint('Allow the microphone in your browser settings, then press retry. You can also type instead.');
        setTextFallback(true);
        setPhase('error');
        return;
      }
      setError(`Speech recognition problem: ${event.error}`);
      setErrorHint('Check your connection and try again, or type your reply.');
      setMicState('error');
      setPhase('error');
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      if (pausedRef.current || mutedRef.current) return;
      if (['listening', 'user-speaking'].includes(stateRef.current)) setPhase('listening');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
    }
  }, [language, sendUtterance, setPhase, stopRecognition]);

  /* ---------------------------------------------------------------- session */

  const startSession = async () => {
    setError('');
    setErrorHint('');
    setSummary(null);
    setPhase('connecting');
    setMicState('requesting');
    try {
      const data = await apiPost('/voice/session', { topic: suggestedTopic ?? undefined });
      if (!mountedRef.current) return;
      setSession({
        ...data,
        startedAt: new Date().toISOString(),
        targetLanguage: profile?.targetLanguage,
      });
      sessionRef.current = {
        ...data,
        startedAt: new Date().toISOString(),
        targetLanguage: profile?.targetLanguage,
      };
      setMessages(
        data.opening?.text
          ? [
              {
                id: 'a-open',
                role: 'ai',
                text: data.opening.text,
                translation: data.opening.translation,
                topic: data.opening.topicLabel,
                at: Date.now(),
              },
            ]
          : [],
      );
      setCorrections([]);
      setElapsed(0);
      setPaused(false);
      setMuted(false);
      setTextFallback(!SpeechRecognitionCtor);
      setPhase('ai-speaking');
      const outcome = await speak(data.opening?.text ?? '', profile?.targetLanguage ?? 'es');
      if (!mountedRef.current) return;
      if (outcome === 'unsupported') setTextFallback(true);
      setPhase('listening');
      if (!textFallbackRef.current) startListening();
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err.message);
      setErrorHint(err.data?.canRetryInDemo ? 'Retry to continue in demo mode.' : '');
      setPhase('error');
      setMicState('error');
    }
  };

  const endSession = async (reason = 'user') => {
    const active = sessionRef.current;
    if (!active || stateRef.current === 'ended') return;
    stopRecognition();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setMicState('off');
    setPhase('ended');
    try {
      const data = await apiPost('/voice/end', { conversationId: active.conversationId });
      if (!mountedRef.current) return;
      setSummary({ ...data, reason });
      setCorrections(data.corrections ?? corrections);
      await refreshSession();
    } catch (err) {
      if (!mountedRef.current) return;
      setError(`The session ended, but saving it failed: ${err.message}`);
      setPhase('error');
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next) {
      stopRecognition();
      setMicState('muted');
      setInterim('');
      if (stateRef.current === 'listening') setPhase('listening');
    } else if (stateRef.current === 'listening') {
      setTextFallback(!SpeechRecognitionCtor);
      textFallbackRef.current = !SpeechRecognitionCtor;
      startListening();
    }
  };

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    pausedRef.current = next;
    if (next) {
      stopRecognition();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setMicState('paused');
      setInterim('');
      setPhase('paused');
    } else {
      setPhase('listening');
      if (!muted && !textFallbackRef.current) startListening();
    }
  };

  const retry = () => {
    if (session) {
      setPhase('listening');
      setError('');
      if (!muted) {
        setTextFallback(!SpeechRecognitionCtor);
        textFallbackRef.current = !SpeechRecognitionCtor;
        startListening();
      }
    } else {
      startSession();
    }
  };

  const submitTyped = async (event) => {
    event.preventDefault();
    const value = typed.trim();
    if (!value) return;
    setTyped('');
    await sendUtterance(value);
  };

  const saveWord = async (correction) => {
    try {
      const data = await apiPost('/vocabulary', {
        term: correction.better,
        meaning: correction.explanation,
        translation: correction.gloss,
        example: correction.example,
        language: language,
        source: 'correction',
      });
      setSavedWords((prev) => [...prev, data.entry.id]);
      setNotice('Saved to your vocabulary library.');
    } catch (err) {
      setNotice(err.message);
    }
  };

  const practiseCorrection = async (correction) => {
    await apiPost(`/corrections/${correction.id}/practise`, {});
    setCorrections((prev) => prev.map((item) => (item.id === correction.id ? { ...item, practisedAt: new Date().toISOString() } : item)));
    setTyped(correction.better);
    setNotice('Say it once more with the improved phrasing.');
  };

  const isDemo = session ? session.mode === 'demo' : !(voice?.configured ?? false);
  const remaining = session ? Math.max(0, session.limitSeconds - elapsed) : 0;

  const statusTone = useMemo(() => {
    if (state === 'error') return 'danger';
    if (state === 'paused' || state === 'ended') return 'muted';
    if (isDemo) return 'warn';
    return 'cyan';
  }, [state, isDemo]);

  return (
    <div className={`conversation ${state === 'ended' && summary ? 'is-ended' : ''}`}>
      <header className="conv-head">
        <button type="button" className="icon-btn" onClick={() => (session && state !== 'ended' ? endSession('back') : history.back())} aria-label="Close session">
          <Icon name="x" size={20} />
        </button>
        <div className="conv-head-main">
          <strong>{profile?.targetLanguageName ?? profile?.targetLanguage ?? 'Practice'}</strong>
          <small>
            {session ? `${formatClock(elapsed)} · ${remaining > 0 ? `${formatDuration(remaining)} left` : 'limit reached'}` : 'Not started'}
          </small>
        </div>
        <div className="conv-head-badges">
          <Badge tone={statusTone}>{isDemo ? 'Demo engine' : `Live · ${session?.provider ?? voice?.provider}`}</Badge>
          <span className={`conn ${micState === 'active' ? 'is-on' : ''}`} title={`Microphone: ${micState}`}>
            <span className="conn-dot" aria-hidden="true" />
            <span className="sr-only">Microphone {micState}</span>
          </span>
        </div>
      </header>

      <div className="conv-body">
        <div className="orb-stage">
          <Orb state={state} size="lg" />
          <p className="orb-label" aria-live="polite">
            {state === 'idle' && 'Ready when you are'}
            {state === 'connecting' && 'Connecting to your companion…'}
            {state === 'listening' && (muted ? 'Microphone muted' : 'Listening — just speak')}
            {state === 'user-speaking' && 'Hearing you…'}
            {state === 'processing' && 'Thinking about what you said'}
            {state === 'ai-speaking' && 'Your companion is speaking'}
            {state === 'interrupted' && 'Go ahead, I am listening'}
            {state === 'paused' && 'Session paused — microphone is off'}
            {state === 'error' && 'Something went wrong'}
            {state === 'ended' && 'Session ended'}
          </p>
          {session ? <p className="conv-topic">Topic · {topicLabel}</p> : null}
          {isDemo ? (
            <p className="demo-note">
              <Icon name="info" size={14} /> Demo conversation: scripted replies, browser speech recognition and
              browser speech output. Not a live AI model.
            </p>
          ) : null}
        </div>

        {state === 'idle' ? (
          <div className="conv-start card">
            <h1>Live conversation</h1>
            <p>
              Your companion speaks first, asks questions and hands the turn back to you. After you press start
              you do not need to press anything between turns — only the mute, pause and end controls.
            </p>
            {suggestedTopic ? (
              <p className="muted small">
                Suggested topic: <strong>{suggestedTopic}</strong>
              </p>
            ) : null}
            <ul className="conv-checklist">
              <li>
                <Icon name="check" size={15} /> Microphone is only captured while the session is open
              </li>
              <li>
                <Icon name="check" size={15} /> Mute, pause and end are always one tap away
              </li>
              <li>
                <Icon name="check" size={15} /> Your companion is an AI and will say so
              </li>
            </ul>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={startSession}>
              <Icon name="mic" size={18} /> Start session
            </button>
          </div>
        ) : null}

        {state === 'connecting' ? (
          <div className="conv-start card centered">
            <Spinner label="Connecting" />
            <p className="muted">Opening a session and checking your allowance…</p>
          </div>
        ) : null}

        {state === 'error' ? (
          <div className="conv-error card" role="alert">
            <h2>We could not keep the conversation going</h2>
            <p>{error}</p>
            {errorHint ? <p className="muted small">{errorHint}</p> : null}
            <div className="row-actions">
              <button type="button" className="btn btn-primary" onClick={retry}>
                Retry
              </button>
              {session ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setTextFallback(true);
                    setError('');
                    setErrorHint('');
                    setPhase('listening');
                  }}
                >
                  <Icon name="text" size={16} /> Type instead
                </button>
              ) : null}
              {session ? (
                <button type="button" className="btn btn-ghost" onClick={() => endSession('error')}>
                  End and save
                </button>
              ) : (
                <Link className="btn btn-ghost" to="/app">
                  Back home
                </Link>
              )}
            </div>
          </div>
        ) : null}

        {session && !['idle', 'connecting', 'error', 'ended'].includes(state) ? (
          <>
            {showTranscript ? (
              <div className="transcript card" ref={transcriptEndRef} aria-live="polite">
                {messages.length === 0 && !interim ? (
                  <p className="muted small">Your transcript will appear here.</p>
                ) : null}
                {messages.map((message) => (
                  <div key={message.id} className={`bubble ${message.role}`}>
                    <span className="bubble-role">{message.role === 'ai' ? 'Companion' : 'You'}</span>
                    <p>{message.text}</p>
                    {message.translation ? <small className="bubble-trans">{message.translation}</small> : null}
                  </div>
                ))}
                {interim ? (
                  <div className="bubble user is-interim">
                    <span className="bubble-role">You</span>
                    <p>{interim}</p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {corrections.length > 0 ? (
              <div className="correction-panel card">
                <div className="section-head">
                  <h2>Gentle corrections</h2>
                  <span className="muted small">{corrections.length} so far</span>
                </div>
                {corrections.slice(0, 3).map((correction) => (
                  <article key={correction.id} className="correction">
                    <p className="correction-said">
                      You said: <em>{correction.said}</em>
                    </p>
                    <p className="correction-better">
                      More natural: <strong>{correction.better}</strong>
                    </p>
                    {correction.gloss ? <p className="muted small">{correction.gloss}</p> : null}
                    <p className="small">{correction.explanation}</p>
                    <p className="correction-example">“{correction.example}”</p>
                    <div className="row-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => practiseCorrection(correction)}>
                        <Icon name="repeat" size={15} /> Practise
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => saveWord(correction)}
                        disabled={savedWords.includes(correction.id)}
                      >
                        <Icon name="book" size={15} /> {savedWords.includes(correction.id) ? 'Saved' : 'Save word'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}

            {textFallback ? (
              <form className="typed-form card" onSubmit={submitTyped}>
                <label className="field">
                  <span className="field-label">Type instead of speaking</span>
                  <span className="typed-row">
                    <input
                      className="input"
                      value={typed}
                      onChange={(event) => setTyped(event.target.value)}
                      placeholder="Type what you would say…"
                      aria-label="Type your reply"
                    />
                    <button type="submit" className="btn btn-primary" disabled={!typed.trim()}>
                      <Icon name="send" size={18} />
                    </button>
                  </span>
                </label>
                <p className="fineprint">
                  <Icon name="info" size={14} /> Speech recognition is unavailable or was blocked in this
                  browser, so typed turns use the same conversation engine.
                </p>
              </form>
            ) : null}

            <div className="conv-controls">
              <button
                type="button"
                className={`control ${muted ? 'is-active' : ''}`}
                onClick={toggleMute}
                aria-pressed={muted}
              >
                <Icon name={muted ? 'mic-off' : 'mic'} size={22} />
                <span>{muted ? 'Unmute' : 'Mute'}</span>
              </button>
              <button
                type="button"
                className={`control ${paused ? 'is-active' : ''}`}
                onClick={togglePause}
                aria-pressed={paused}
              >
                <Icon name={paused ? 'play' : 'pause'} size={22} />
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>
              <button type="button" className="control" onClick={() => setShowTranscript((prev) => !prev)} aria-pressed={showTranscript}>
                <Icon name={showTranscript ? 'eye-off' : 'eye'} size={22} />
                <span>{showTranscript ? 'Hide text' : 'Show text'}</span>
              </button>
              <button type="button" className="control control-end" onClick={() => endSession('user')}>
                <Icon name="phone-off" size={22} />
                <span>End</span>
              </button>
            </div>

            <div className="intent-row">
              <button type="button" className="chip" onClick={() => sendUtterance('', 'slower')}>
                <Icon name="gauge" size={15} /> Slower
              </button>
              <button type="button" className="chip" onClick={() => sendUtterance('', 'repeat')}>
                <Icon name="repeat" size={15} /> Repeat that
              </button>
              <button type="button" className="chip" onClick={() => sendUtterance('', 'clarify')}>
                <Icon name="info" size={15} /> Explain in my language
              </button>
            </div>
          </>
        ) : null}

        {state === 'ended' && summary ? (
          <div className="conv-summary card">
            <Badge tone="cyan">Session saved</Badge>
            <h1>Nice work, {user?.displayName ?? 'learner'}</h1>
            <div className="summary-grid">
              <div>
                <span className="stat-label">Spoken</span>
                <strong>{formatDuration(summary.session.durationSeconds)}</strong>
              </div>
              <div>
                <span className="stat-label">Turns</span>
                <strong>{summary.session.turnCount}</strong>
              </div>
              <div>
                <span className="stat-label">Corrections</span>
                <strong>{summary.corrections.length}</strong>
              </div>
              <div>
                <span className="stat-label">Left today</span>
                <strong>{Math.round((summary.allowance?.remainingSeconds ?? 0) / 60)} min</strong>
              </div>
            </div>
            {summary.closing ? (
              <div className="closing-note">
                <p>{summary.closing.text}</p>
                {summary.closing.translation ? <small className="muted">{summary.closing.translation}</small> : null}
              </div>
            ) : null}
            {summary.corrections.length > 0 ? (
              <div className="correction-panel">
                <h2>Debrief</h2>
                {summary.corrections.map((correction) => (
                  <article key={correction.id} className="correction">
                    <p className="correction-said">
                      You said: <em>{correction.said}</em>
                    </p>
                    <p className="correction-better">
                      More natural: <strong>{correction.better}</strong>
                    </p>
                    <p className="small">{correction.explanation}</p>
                    <p className="correction-example">“{correction.example}”</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="muted">No corrections this time — the engine had nothing to flag.</p>
            )}
            <p className="muted small">
              {summary.savedTranscript
                ? 'Transcript kept because you enabled transcript saving in settings.'
                : 'Transcript discarded because transcript saving is off in your privacy settings.'}
            </p>
            <div className="row-actions">
              <button type="button" className="btn btn-primary" onClick={startSession}>
                <Icon name="mic" size={17} /> Start another
              </button>
              <Link className="btn btn-ghost" to="/app">
                Back home
              </Link>
              <Link className="btn btn-ghost" to="/app/vocabulary">
                Vocabulary
              </Link>
            </div>
          </div>
        ) : null}

        {notice ? (
          <div className="toast" role="status">
            {notice}
            <button type="button" onClick={() => setNotice('')} aria-label="Dismiss">
              <Icon name="x" size={14} />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
