import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { STATIONS } from '../content/content';
import { formatMs } from '../game/clock';
import type { RunState } from '../game/types';

/** Fixed 1920×1080 stage, scaled to fit the window (letterboxed). */
export function Stage({ children }: { children: ComponentChildren }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(innerWidth / 1920, innerHeight / 1080));
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);
  return (
    <div class="stage-outer">
      <div class="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }} data-testid="stage">
        {children}
      </div>
    </div>
  );
}

export function Img({ src, alt = '', class: cls }: { src?: string; alt?: string; class?: string }) {
  const [failed, setFailed] = useState(false);
  return <img class={cls} alt={alt} src={!src || failed ? 'img/fallback.png' : src} onError={() => setFailed(true)} />;
}

/** Smoothly counts towards the target value. */
export function useAnimatedNumber(target: number, durationMs = 900): number {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const initial = from.current;
    if (initial === target) return;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(initial + (target - initial) * eased);
      setValue(v);
      from.current = v;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

export function Gifts({ value, testid }: { value: number; testid?: string }) {
  const v = useAnimatedNumber(value);
  return (
    <span class="gifts" data-testid={testid} data-value={value}>
      🎁 {v.toLocaleString('de-AT')}
    </span>
  );
}

export function RescueMeter({ value, big = false }: { value: number; big?: boolean }) {
  const v = useAnimatedNumber(value, 1500);
  return (
    <div class={`meter ${big ? 'meter-big' : ''} ${v >= 80 ? 'meter-hot' : ''}`} data-testid="rescue-meter" data-value={value}>
      <span class="meter-label">🎄 Rescue Meter</span>
      <div class="meter-track">
        <div class="meter-fill" style={{ width: `${v}%` }} />
      </div>
      <span class="meter-value">{v} %</span>
    </div>
  );
}

export function Countdown({ remainingMs, big = false }: { remainingMs: number; big?: boolean }) {
  const cls = remainingMs <= 0 ? 'timer over' : remainingMs <= 30_000 ? 'timer warn' : 'timer';
  return (
    <div class={`${cls} ${big ? 'timer-big' : ''}`} data-testid="timer">
      ⏱ {formatMs(Math.max(0, remainingMs))}
      {remainingMs < 0 && <span class="overtime"> +{formatMs(-remainingMs)}</span>}
    </div>
  );
}

/** Melting snowman for the timebox bonus. */
/** Sun that slowly comes out from behind a cloud; fully out = mission timebox used up. */
export function SunCloud({ progress }: { progress: number }) {
  const p = Math.max(0, Math.min(1, progress));
  const dx = -92 * p;
  const dy = -18 * p;
  return (
    <svg class={`sun-cloud ${p >= 1 ? 'sun-full' : ''}`} viewBox="0 0 200 110" width="240" height="132" aria-hidden="true" data-testid="sun" data-progress={p.toFixed(2)}>
      <g class="sun" style={{ transform: `translate(${dx}px, ${dy}px)` }}>
        <g stroke="#f5b82e" stroke-width="5" stroke-linecap="round" opacity={Math.min(1, p * 1.6)}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return <line key={i} x1={120 + Math.cos(a) * 32} y1={62 + Math.sin(a) * 32} x2={120 + Math.cos(a) * 42} y2={62 + Math.sin(a) * 42} />;
          })}
        </g>
        <circle cx="120" cy="62" r="26" fill="#ffd34d" stroke="#f0a81c" stroke-width="3" />
      </g>
      <g class="cloud" fill="#f4f6fb" stroke="#b9c6d6" stroke-width="2">
        <ellipse cx="122" cy="76" rx="60" ry="22" />
        <circle cx="96" cy="62" r="24" />
        <circle cx="130" cy="50" r="30" />
        <circle cx="160" cy="66" r="21" />
        <ellipse cx="122" cy="80" rx="58" ry="18" stroke="none" />
      </g>
    </svg>
  );
}

export function Snowman({ value, max, sun }: { value: number; max: number; sun?: number }) {
  const f = max > 0 ? value / max : 0;
  const melt = 1 - f;
  return (
    <div class="snowman" data-testid="snowman" data-value={value}>
      {sun !== undefined && <SunCloud progress={sun} />}
      <svg viewBox="0 0 120 150" width="120" height="150" aria-hidden="true">
        <ellipse cx="60" cy="142" rx={20 + 40 * melt} ry={4 + 5 * melt} fill="#cfe6f5" opacity="0.9" />
        <g transform={`translate(60 140) scale(${1 - 0.15 * melt} ${Math.max(0.05, f)}) translate(-60 -140)`}>
          <circle cx="60" cy="110" r="30" fill="#fffdf7" stroke="#b9cbd6" stroke-width="2" />
          <circle cx="60" cy="65" r="22" fill="#fffdf7" stroke="#b9cbd6" stroke-width="2" />
          <circle cx="53" cy="60" r="2.5" fill="#333" />
          <circle cx="67" cy="60" r="2.5" fill="#333" />
          <polygon points="60,66 78,70 60,72" fill="#e8742a" />
          <rect x="44" y="34" width="32" height="12" fill="#7a1f1f" />
          <rect x="49" y="18" width="22" height="18" fill="#7a1f1f" />
          <rect x="40" y="82" width="40" height="7" rx="3" fill="#2f5d3a" />
        </g>
      </svg>
      <div class="snowman-label">
        Zeitbonus <strong>{value}</strong> / {max}
      </div>
    </div>
  );
}

export function NorthPoleMap({ run }: { run: RunState }) {
  return (
    <div class="map" data-testid="map">
      {STATIONS.map((s, i) => {
        const done = run.completed.includes(s.id);
        const skipped = run.skipped.includes(s.id);
        const current = i === run.stationIndex;
        const cls = done ? 'done' : skipped ? 'skipped' : current ? 'current' : 'locked';
        return (
          <div class={`map-station ${cls}`} key={s.id} title={s.title}>
            <span class="map-emoji">{done || current ? s.emoji : skipped ? '·' : '🔒'}</span>
            <span class="map-name">{done || current ? s.title : s.teaser}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Confetti({ count = 80 }: { count?: number }) {
  const pieces = Array.from({ length: count }, (_, i) => i);
  const symbols = ['❄️', '⭐', '✨', '🎁', '❄️', '🎄'];
  return (
    <div class="confetti" aria-hidden="true">
      {pieces.map((i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            animationDelay: `${(i % 20) * 0.15}s`,
            animationDuration: `${3 + (i % 5)}s`,
            fontSize: `${18 + (i % 4) * 8}px`,
          }}
        >
          {symbols[i % symbols.length]}
        </span>
      ))}
    </div>
  );
}
