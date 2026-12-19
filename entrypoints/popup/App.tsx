
import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';

import type { FocusState } from '../../types/focus';

import './App.css';

const DEFAULT_STATE: FocusState = {
  isActive: false,
  startedAt: null,
  endsAt: null,
  durationMinutes: 25,
  additionalBlockedDomains: [],
  blockedDomains: [],
};

const PRESETS = [25, 45, 60];

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000),
  );

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function App() {
  const [focusState, setFocusState] =
    useState<FocusState>(DEFAULT_STATE);

  const [selectedDuration, setSelectedDuration] =
    useState(25);

  const [remainingTime, setRemainingTime] =
    useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function refreshState() {
    try {
      const state: FocusState =
        await browser.runtime.sendMessage({
          type: 'GET_FOCUS_STATE',
        });

      setFocusState(state);

      if (!state.isActive) {
        setSelectedDuration(state.durationMinutes || 25);
      }

      setError('');
    } catch {
      setError('Unable to communicate with Unloop.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshState();

    const interval = window.setInterval(() => {
      void refreshState();
    }, 5000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!focusState.isActive || !focusState.endsAt) {
      setRemainingTime(0);
      return;
    }

    const updateCountdown = () => {
      const remaining = focusState.endsAt! - Date.now();

      setRemainingTime(Math.max(0, remaining));
    };

    updateCountdown();

    const interval = window.setInterval(
      updateCountdown,
      1000,
    );

    return () => window.clearInterval(interval);
  }, [focusState.isActive, focusState.endsAt]);

  async function toggleFocus() {
    setLoading(true);
    setError('');

    try {
      const state: FocusState =
        await browser.runtime.sendMessage({
          type: focusState.isActive
            ? 'STOP_FOCUS'
            : 'START_FOCUS',
          durationMinutes: selectedDuration,
        });

      setFocusState(state);
    } catch {
      setError('Unable to update Focus Mode.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="unloop">
      <header className="header">
        <h1>Unloop</h1>
        <span className="brand-icon">∞</span>
      </header>

      <section className="focus-card">
        <p className="eyebrow">
          YOUR ATTENTION MATTERS
        </p>

        <h2>
          {focusState.isActive
            ? 'Stay focused.'
            : 'Ready to focus?'}
        </h2>

        <p className="description">
          {focusState.isActive
            ? 'Your distracting websites are restricted.'
            : 'Choose your focus duration and take control.'}
        </p>

        {focusState.isActive ? (
          <div className="timer">
            <span className="timer-value">
              {formatTime(remainingTime)}
            </span>

            <span className="timer-label">
              TIME REMAINING
            </span>
          </div>
        ) : (
          <div className="duration-section">
            <p className="duration-label">
              SELECT DURATION
            </p>

            <div className="duration-options">
              {PRESETS.map((duration) => (
                <button
                  key={duration}
                  className={
                    selectedDuration === duration
                      ? 'duration-button selected'
                      : 'duration-button'
                  }
                  onClick={() =>
                    setSelectedDuration(duration)
                  }
                >
                  {duration}m
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          className={`focus-button ${
            focusState.isActive ? 'active' : ''
          }`}
          onClick={toggleFocus}
          disabled={loading}
        >
          {loading
            ? 'Please wait...'
            : focusState.isActive
              ? 'End Focus Mode'
              : 'Start Focus Mode'}
        </button>

        {error && <p className="error">{error}</p>}
      </section>

      <section className="blocked-section">
        <h3>Mandatory restrictions</h3>

        {['Instagram', 'TikTok'].map((website) => (
          <div className="website" key={website}>
            <span>{website}</span>

            <span
              className={
                focusState.isActive
                  ? 'blocked'
                  : 'available'
              }
            >
              {focusState.isActive
                ? 'Restricted'
                : 'Available'}
            </span>
          </div>
        ))}
      </section>

      <footer>
        Less distraction. More intention.
      </footer>
    </main>
  );
}

export default App;
