
import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';

import './App.css';

interface FocusState {
  isActive: boolean;
  startedAt: number | null;
  additionalBlockedDomains: string[];
  blockedDomains: string[];
}

function App() {
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function refreshState() {
    try {
      const state: FocusState =
        await browser.runtime.sendMessage({
          type: 'GET_FOCUS_STATE',
        });

      setIsActive(state.isActive);
      setError('');
    } catch {
      setError('Unable to communicate with Unloop.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshState();
  }, []);

  async function toggleFocus() {
    setLoading(true);
    setError('');

    try {
      const state: FocusState =
        await browser.runtime.sendMessage({
          type: isActive ? 'STOP_FOCUS' : 'START_FOCUS',
        });

      setIsActive(state.isActive);
    } catch {
      setError('Could not update Focus Mode.');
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
        <p className="eyebrow">YOUR ATTENTION MATTERS</p>

        <h2>
          {isActive ? 'Stay focused.' : 'Ready to focus?'}
        </h2>

        <p className="description">
          {isActive
            ? 'Your distracting websites are restricted.'
            : 'Take control of your browsing experience.'}
        </p>

        <button
          className={`focus-button ${isActive ? 'active' : ''}`}
          onClick={toggleFocus}
          disabled={loading}
        >
          {loading
            ? 'Please wait...'
            : isActive
              ? 'End Focus Mode'
              : 'Start Focus Mode'}
        </button>

        {error && <p className="error">{error}</p>}
      </section>

      <section className="blocked-section">
        <h3>Mandatory restrictions</h3>

        <div className="website">
          <span>Instagram</span>
          <span className={isActive ? 'blocked' : 'available'}>
            {isActive ? 'Restricted' : 'Available'}
          </span>
        </div>

        <div className="website">
          <span>TikTok</span>
          <span className={isActive ? 'blocked' : 'available'}>
            {isActive ? 'Restricted' : 'Available'}
          </span>
        </div>
      </section>

      <footer>
        Less distraction. More intention.
      </footer>
    </main>
  );
}

export default App;
