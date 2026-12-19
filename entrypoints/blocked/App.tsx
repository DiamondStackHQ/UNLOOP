
import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';

import type { FocusState } from '../../types/focus';

import './style.css';

const DEFAULT_STATE: FocusState = {
  isActive: false,
  startedAt: null,
  endsAt: null,
  durationMinutes: 25,
  additionalBlockedDomains: [],
  blockedDomains: [],
};

function formatTime(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds,
  ).padStart(2, '0')}`;
}

function App() {
  const [state, setState] = useState<FocusState>(DEFAULT_STATE);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadState() {
      try {
        const result: FocusState =
          await browser.runtime.sendMessage({
            type: 'GET_FOCUS_STATE',
          });

        if (mounted) {
          setState(result);
        }
      } catch (error) {
        console.error('Unable to retrieve focus state:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadState();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!state.isActive || !state.endsAt) {
      setRemaining(0);
      return;
    }

    const update = () => {
      setRemaining(Math.max(0, state.endsAt! - Date.now()));
    };

    update();

    const interval = window.setInterval(update, 1000);

    return () => window.clearInterval(interval);
  }, [state.isActive, state.endsAt]);

  return (
    <main className="blocked-page">
      <header className="blocked-header">
        <div className="brand">
          <span className="brand-symbol">∞</span>
          <span>UNLOOP</span>
        </div>

        <span className="focus-indicator">
          <span className="indicator-dot" />
          FOCUS ACTIVE
        </span>
      </header>

      <section className="blocked-content">
        <div className="shield">
          <span>✓</span>
        </div>

        <p className="eyebrow">A LITTLE REMINDER</p>

        <h1>
          You've got
          <span> better things to do.</span>
        </h1>

        <p className="message">
          You chose to protect your attention.
          Don't let a moment of temptation take
          that decision away from you.
        </p>

        <div className="timer-card">
          <p>FOCUS TIME REMAINING</p>

          <div className="timer">
            {loading
              ? '--:--'
              : state.isActive
                ? formatTime(remaining)
                : 'Focus ended'}
          </div>

          <span className="timer-caption">
            One moment at a time.
          </span>
        </div>

        <p className="encouragement">
          Return to what matters.
        </p>
      </section>

      <footer className="blocked-footer">
        <span>Less distraction.</span>
        <span>More intention.</span>
      </footer>
    </main>
  );
}

export default App;
