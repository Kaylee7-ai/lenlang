const LABELS = {
  idle: 'Ready when you are',
  connecting: 'Connecting…',
  listening: 'Listening',
  'user-speaking': 'You are speaking',
  processing: 'Thinking about what you said',
  'ai-speaking': 'Your companion is speaking',
  interrupted: 'Interrupted — go ahead',
  paused: 'Paused',
  error: 'Connection problem',
  ended: 'Session ended',
};

export function orbLabel(state) {
  return LABELS[state] ?? LABELS.idle;
}

const BAR_COUNT = 5;

export function Orb({ state = 'idle', size = 'lg', level = 0, muted = false }) {
  const speaking = state === 'ai-speaking';
  const userSpeaking = state === 'user-speaking';
  const active = speaking || userSpeaking;
  const scale = Math.min(1.18, 1 + level * 0.35);

  return (
    <div
      className={`orb-wrap orb-${size}`}
      data-state={state}
      data-muted={muted ? 'true' : 'false'}
      role="img"
      aria-label={`Voice orb — ${orbLabel(state)}`}
    >
      <span className="orb-halo" aria-hidden="true" />
      <span className="orb-ring orb-ring-1" aria-hidden="true" />
      <span className="orb-ring orb-ring-2" aria-hidden="true" />
      <span className="orb-ring orb-ring-3" aria-hidden="true" />
      <div className="orb" style={active ? { transform: `scale(${scale.toFixed(3)})` } : undefined}>
        <span className="orb-core" aria-hidden="true" />
        <span className="orb-sheen" aria-hidden="true" />
        <span className={`wave ${active ? 'is-active' : ''}`} aria-hidden="true">
          {Array.from({ length: BAR_COUNT }).map((_, index) => (
            <i key={index} style={{ '--i': index }} />
          ))}
        </span>
      </div>
    </div>
  );
}
