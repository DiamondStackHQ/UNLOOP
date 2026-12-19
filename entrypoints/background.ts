
import { browser } from 'wxt/browser';

import {
  enableRestrictions,
  disableRestrictions,
} from '../utils/domain/restriction-engine';

interface FocusState {
  isActive: boolean;
  startedAt: number | null;
  additionalBlockedDomains: string[];
  blockedDomains: string[];
}

const STORAGE_KEY = 'unloop.focusState';

const DEFAULT_STATE: FocusState = {
  isActive: false,
  startedAt: null,
  additionalBlockedDomains: [],
  blockedDomains: [],
};

async function getFocusState(): Promise<FocusState> {
  const result = await browser.storage.local.get(STORAGE_KEY);

  return (result[STORAGE_KEY] as FocusState | undefined) ?? DEFAULT_STATE;
}

async function startFocus(): Promise<FocusState> {
  const previousState = await getFocusState();

  const blockedDomains = await enableRestrictions(
    previousState.additionalBlockedDomains,
  );

  const nextState: FocusState = {
    ...previousState,
    isActive: true,
    startedAt: Date.now(),
    blockedDomains,
  };

  await browser.storage.local.set({
    [STORAGE_KEY]: nextState,
  });

  return nextState;
}

async function stopFocus(): Promise<FocusState> {
  await disableRestrictions();

  const previousState = await getFocusState();

  const nextState: FocusState = {
    ...previousState,
    isActive: false,
    startedAt: null,
    blockedDomains: [],
  };

  await browser.storage.local.set({
    [STORAGE_KEY]: nextState,
  });

  return nextState;
}

async function restoreFocusState(): Promise<void> {
  const state = await getFocusState();

  if (state.isActive) {
    await enableRestrictions(state.additionalBlockedDomains);
  } else {
    await disableRestrictions();
  }
}

export default defineBackground(() => {
  console.log('Unloop background service worker started.');

  void restoreFocusState().catch(console.error);

  browser.runtime.onMessage.addListener((message: any) => {
    switch (message?.type) {
      case 'GET_FOCUS_STATE':
        return getFocusState();

      case 'START_FOCUS':
        return startFocus();

      case 'STOP_FOCUS':
        return stopFocus();

      default:
        return undefined;
    }
  });
});
