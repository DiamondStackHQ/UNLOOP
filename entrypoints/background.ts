
import { browser } from 'wxt/browser';

import type { FocusState } from '../types/focus';
import { normalizeDomain } from '../utils/domain/normalize-domain';

import {
  enableRestrictions,
  disableRestrictions,
} from '../utils/domain/restriction-engine';

const STORAGE_KEY = 'unloop.focusState';
const FOCUS_ALARM = 'unloop.focusExpiration';

const DEFAULT_STATE: FocusState = {
  isActive: false,
  startedAt: null,
  endsAt: null,
  durationMinutes: 25,
  additionalBlockedDomains: [],
  blockedDomains: [],
};

let operationQueue: Promise<unknown> = Promise.resolve();

/**
 * Serialize focus operations to avoid overlapping
 * rule updates and session state changes.
 */
function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = operationQueue.then(operation, operation);

  operationQueue = result.catch(() => undefined);

  return result;
}

async function getFocusState(): Promise<FocusState> {
  const result = await browser.storage.local.get(STORAGE_KEY);

  return (result[STORAGE_KEY] as FocusState | undefined) ?? DEFAULT_STATE;
}

async function saveFocusState(state: FocusState): Promise<void> {
  await browser.storage.local.set({
    [STORAGE_KEY]: state,
  });
}

async function startFocus(
  durationMinutes: number,
): Promise<FocusState> {
  return serialize(async () => {
    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 1 ||
      durationMinutes > 480
    ) {
      throw new Error('Session duration must be between 1 and 480 minutes.');
    }

    const previousState = await getFocusState();

    const now = Date.now();
    const endsAt = now + durationMinutes * 60 * 1000;

    const blockedDomains = await enableRestrictions(
      previousState.additionalBlockedDomains,
    );

    const nextState: FocusState = {
      ...previousState,
      isActive: true,
      startedAt: now,
      endsAt,
      durationMinutes,
      blockedDomains,
    };

    await saveFocusState(nextState);

    await browser.alarms.create(FOCUS_ALARM, {
      when: endsAt,
    });

    return nextState;
  });
}

async function stopFocus(): Promise<FocusState> {
  return serialize(async () => {
    await disableRestrictions();

    await browser.alarms.clear(FOCUS_ALARM);

    const previousState = await getFocusState();

    const nextState: FocusState = {
      ...previousState,
      isActive: false,
      startedAt: null,
      endsAt: null,
      blockedDomains: [],
    };

    await saveFocusState(nextState);

    return nextState;
  });
}

/**
 * Restores restrictions and expiration alarms
 * after browser or service worker restarts.
 */
async function restoreFocusState(): Promise<void> {
  return serialize(async () => {
    const state = await getFocusState();

    if (!state.isActive || !state.endsAt) {
      await disableRestrictions();
      await browser.alarms.clear(FOCUS_ALARM);
      return;
    }

    if (Date.now() >= state.endsAt) {
      await disableRestrictions();
      await browser.alarms.clear(FOCUS_ALARM);

      await saveFocusState({
        ...state,
        isActive: false,
        startedAt: null,
        endsAt: null,
        blockedDomains: [],
      });

      return;
    }

    const blockedDomains = await enableRestrictions(
      state.additionalBlockedDomains,
    );

    await saveFocusState({
      ...state,
      blockedDomains,
    });

    await browser.alarms.create(FOCUS_ALARM, {
      when: state.endsAt,
    });
  });
}

async function addBlockedDomain(
  input: string,
): Promise<FocusState> {
  return serialize(async () => {
    const domain = normalizeDomain(input);
    const previousState = await getFocusState();

    const additionalBlockedDomains = [
      ...new Set([
        ...previousState.additionalBlockedDomains,
        domain,
      ]),
    ].filter(
      (item) =>
        item !== 'instagram.com' &&
        item !== 'tiktok.com',
    );

    const blockedDomains = previousState.isActive
      ? await enableRestrictions(additionalBlockedDomains)
      : [];

    const nextState: FocusState = {
      ...previousState,
      additionalBlockedDomains,
      blockedDomains,
    };

    await saveFocusState(nextState);

    return nextState;
  });
}

async function removeBlockedDomain(
  input: string,
): Promise<FocusState> {
  return serialize(async () => {
    const domain = normalizeDomain(input);

    if (
      domain === 'instagram.com' ||
      domain === 'tiktok.com'
    ) {
      throw new Error(
        'Mandatory websites cannot be removed.',
      );
    }

    const previousState = await getFocusState();

    const additionalBlockedDomains =
      previousState.additionalBlockedDomains.filter(
        (item) => item !== domain,
      );

    const blockedDomains = previousState.isActive
      ? await enableRestrictions(additionalBlockedDomains)
      : [];

    const nextState: FocusState = {
      ...previousState,
      additionalBlockedDomains,
      blockedDomains,
    };

    await saveFocusState(nextState);

    return nextState;
  });
}

export default defineBackground(() => {
  console.log('Unloop focus manager initialized.');

  void restoreFocusState().catch(console.error);

  browser.runtime.onStartup.addListener(() => {
    void restoreFocusState().catch(console.error);
  });

  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === FOCUS_ALARM) {
      void stopFocus().catch(console.error);
    }
  });

  browser.runtime.onMessage.addListener((message: any) => {
    switch (message?.type) {
      case 'GET_FOCUS_STATE':
        return getFocusState();

      case 'START_FOCUS':
        return startFocus(message.durationMinutes);

      case 'STOP_FOCUS':
        return stopFocus();

      case 'ADD_BLOCKED_DOMAIN':
        return addBlockedDomain(message.domain);

      case 'REMOVE_BLOCKED_DOMAIN':
        return removeBlockedDomain(message.domain);

      default:
        return undefined;
    }
  });
});
