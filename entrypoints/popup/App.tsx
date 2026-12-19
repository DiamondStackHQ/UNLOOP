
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

const MANDATORY_WEBSITES = [
  { name: 'Instagram', domain: 'instagram.com' },
  { name: 'TikTok', domain: 'tiktok.com' },
];

function App() {
  const [focusState, setFocusState] =
    useState<FocusState>(DEFAULT_STATE);

  const [domainInput, setDomainInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function refreshState() {
    try {
      const state: FocusState =
        await browser.runtime.sendMessage({
          type: 'GET_FOCUS_STATE',
        });

      setFocusState(state);
      setError('');
    } catch {
      setError('Unable to load your settings.');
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

  async function addWebsite() {
    if (!domainInput.trim()) return;

    setSaving(true);
    setError('');

    try {
      const state: FocusState =
        await browser.runtime.sendMessage({
          type: 'ADD_BLOCKED_DOMAIN',
          domain: domainInput,
        });

      setFocusState(state);
      setDomainInput('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to add website.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeWebsite(domain: string) {
    setSaving(true);
    setError('');

    try {
      const state: FocusState =
        await browser.runtime.sendMessage({
          type: 'REMOVE_BLOCKED_DOMAIN',
          domain,
        });

      setFocusState(state);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to remove website.',
      );
    } finally {
      setSaving(false);
    }
  }

  const isRestricted = (domain: string) =>
    focusState.isActive &&
    focusState.blockedDomains.includes(domain);

  if (loading) {
    return (
      <main className="unloop">
        <p>Loading Unloop...</p>
      </main>
    );
  }

  return (
    <main className="unloop">
      <header className="header">
        <h1>Unloop</h1>
        <span className="brand-icon">∞</span>
      </header>

      <section className="focus-status">
        <div>
          <p className="eyebrow">FOCUS MODE</p>
          <h2>
            {focusState.isActive
              ? 'Restrictions active'
              : 'Restrictions inactive'}
          </h2>
        </div>

        <span
          className={
            focusState.isActive
              ? 'status-dot active-dot'
              : 'status-dot'
          }
        />
      </section>

      <section className="website-section">
        <div className="section-heading">
          <h3>Always restricted</h3>
          <span className="mandatory-label">MANDATORY</span>
        </div>

        {MANDATORY_WEBSITES.map((website) => (
          <div className="website-row" key={website.domain}>
            <div>
              <strong>{website.name}</strong>
              <small>{website.domain}</small>
            </div>

            <span
              className={
                isRestricted(website.domain)
                  ? 'website-status restricted'
                  : 'website-status'
              }
            >
              {isRestricted(website.domain)
                ? 'Restricted'
                : 'Inactive'}
            </span>
          </div>
        ))}
      </section>

      <section className="website-section">
        <h3>Your websites</h3>

        {focusState.additionalBlockedDomains.length === 0 && (
          <p className="empty-state">
            No additional websites added yet.
          </p>
        )}

        {focusState.additionalBlockedDomains.map((domain) => (
          <div className="website-row" key={domain}>
            <div>
              <strong>{domain}</strong>
              <small>
                {isRestricted(domain)
                  ? 'Currently restricted'
                  : 'Ready for focus sessions'}
              </small>
            </div>

            <button
              className="remove-button"
              disabled={saving}
              onClick={() => void removeWebsite(domain)}
              aria-label={`Remove ${domain}`}
            >
              Remove
            </button>
          </div>
        ))}

        <form
          className="add-website-form"
          onSubmit={(event) => {
            event.preventDefault();
            void addWebsite();
          }}
        >
          <input
            type="text"
            placeholder="example.com"
            value={domainInput}
            onChange={(event) =>
              setDomainInput(event.target.value)
            }
            disabled={saving}
          />

          <button
            type="submit"
            disabled={saving || !domainInput.trim()}
          >
            Add
          </button>
        </form>
      </section>

      {error && <p className="error">{error}</p>}

      <footer>
        Less distraction. More intention.
      </footer>
    </main>
  );
}

export default App;
