import { useEffect, useRef, useState } from 'react';
import { CoffeeLoader } from '@-reddacted-/random-things';
import '@-reddacted-/random-things/coffee-loader.css';
import './CoffeeSplash.css';

const SAFETY_TIMEOUT_MS = 8000;
const FADE_MS = 400;
// Resources finished are real events, but the total is unknown mid-load: map count to an
// asymptotic fill driven only by real loads (never a wall-clock timer); window.load fills to 1.
const PROGRESS_HALF_LIFE = 6;

export function CoffeeSplash() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    const loader = new CoffeeLoader({
      size: '150px',
      label: 'Chargement du site',
      theme: 'litha',
    }).mount(container);
    loader.start();

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      loader.complete();
      setClosing(true);
    };

    let observer: PerformanceObserver | undefined;
    if (typeof PerformanceObserver !== 'undefined') {
      let loaded = 0;
      try {
        observer = new PerformanceObserver((list) => {
          if (finished) return;
          loaded += list.getEntries().length;
          loader.setProgress(loaded / (loaded + PROGRESS_HALF_LIFE));
        });
        observer.observe({ type: 'resource', buffered: true });
      } catch {
        observer = undefined;
      }
    }

    if (document.readyState === 'complete') {
      finish();
    } else {
      window.addEventListener('load', finish);
    }
    const safety = window.setTimeout(finish, SAFETY_TIMEOUT_MS);

    return () => {
      observer?.disconnect();
      window.removeEventListener('load', finish);
      window.clearTimeout(safety);
      loader.destroy();
    };
  }, []);

  useEffect(() => {
    if (!closing) return;
    // Fallback: if the opacity transition never fires (e.g. state flipped before first paint),
    // unmount anyway so a blocking overlay can't linger.
    const fallback = window.setTimeout(() => setMounted(false), FADE_MS + 100);
    return () => window.clearTimeout(fallback);
  }, [closing]);

  if (!mounted) return null;

  return (
    <div
      className={`coffee-splash${closing ? ' coffee-splash--closing' : ''}`}
      onTransitionEnd={(event) => {
        if (event.propertyName === 'opacity') setMounted(false);
      }}
    >
      <div ref={containerRef} />
    </div>
  );
}
