import { useMemo } from 'react';

export type AgentActivityState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'speaking';

interface VoiceVisualizerProps {
  state: AgentActivityState;
  audioLevel: number; // normalized 0..1
}

const BAR_WEIGHTS = [0.35, 0.55, 0.8, 0.95, 0.72, 1.0, 0.85, 0.65, 0.9, 0.55, 0.7, 0.4];

export function VoiceVisualizer({ state, audioLevel }: VoiceVisualizerProps) {
  const scales = useMemo(() => {
    const clampedLevel = Math.min(1, Math.max(0.08, audioLevel));
    return BAR_WEIGHTS.map((weight, idx) => {
      if (state === 'listening') {
        return Math.min(1, 0.22 + clampedLevel * weight * 0.95);
      }
      if (state === 'speaking') {
        return 0.35 + weight * 0.6;
      }
      if (state === 'processing') {
        return idx % 2 === 0 ? 0.52 : 0.28;
      }
      return 0.16 + weight * 0.12;
    });
  }, [audioLevel, state]);

  const statusText =
    state === 'listening'
      ? 'Listening to your voice'
      : state === 'processing'
        ? 'Processing safely'
        : state === 'speaking'
          ? 'Playing companion voice'
          : 'Voice & text ready';

  return (
    <div
      className="flex items-center gap-3"
      aria-live="polite"
      aria-label={statusText}
    >
      <div
        className="flex items-center gap-[3px] h-7"
        aria-hidden="true"
      >
        {scales.map((scale, idx) => {
          const isAnimated = state === 'processing' || state === 'speaking';
          return (
            <span
              key={idx}
              className={`block w-[2.5px] h-7 origin-center transition-transform duration-150 ${
                state === 'idle' ? 'bg-zinc-600' : 'bg-[#1450D8]'
              } ${isAnimated ? 'animate-pulse' : ''}`}
              style={{
                transform: `scaleY(${scale.toFixed(3)})`,
                animationDelay: isAnimated ? `${idx * 75}ms` : undefined,
              }}
            />
          );
        })}
      </div>
      <span className="font-mono-label text-[10px] font-semibold text-zinc-400 whitespace-nowrap">
        {statusText}
      </span>
    </div>
  );
}
