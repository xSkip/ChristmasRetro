import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/nunito';
import './styles.css';
import { BeamerView } from './ui/Beamer';
import { Certificate } from './ui/Certificate';
import { ConsoleApp } from './ui/Console';
import { useBeamerStore, useNow } from './ui/store';

function BeamerApp() {
  const state = useBeamerStore();
  const now = useNow(200);
  useEffect(() => {
    document.title = '📽️ Beamer – Save Christmas!';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen().catch(() => {});
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  return (
    <div class="beamer-root" onDblClick={() => document.documentElement.requestFullscreen().catch(() => {})}>
      <BeamerView state={state} now={now} />
    </div>
  );
}

function SoloApp() {
  // Fallback with a single screen: projector view, console in a drawer (key H).
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') setOpen((o) => !o);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  return (
    <div class="solo">
      <BeamerApp />
      <div class={`solo-drawer ${open ? 'open' : ''}`} data-testid="solo-drawer" data-open={String(open)}>
        {open && <ConsoleApp />}
      </div>
      <button class="solo-toggle" onClick={() => setOpen(!open)} title="Moderation ein/aus (H)">
        {open ? '✕' : '☰'}
      </button>
    </div>
  );
}

function Router() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onHash = () => setHash(location.hash);
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  if (hash.startsWith('#/beamer')) return <BeamerApp />;
  if (hash.startsWith('#/solo')) return <SoloApp />;
  if (hash.startsWith('#/certificate/')) return <Certificate id={decodeURIComponent(hash.slice('#/certificate/'.length))} />;
  return <ConsoleApp />;
}

render(<Router />, document.getElementById('app')!);
