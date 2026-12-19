
import { browser } from 'wxt/browser';

import { getBlockedDomains } from './get-blocked-domains';

// Reserved dynamic rule IDs: 1000–19999.
const RULE_ID_START = 1000;
const RULE_ID_END = 20000;

const RESOURCE_TYPES = [
  'main_frame',
  'sub_frame',
  'stylesheet',
  'script',
  'image',
  'font',
  'object',
  'xmlhttprequest',
  'ping',
  'media',
  'websocket',
  'other',
] as const;

/**
 * Removes only rules owned by Unloop.
 */
async function removeUnloopRules(): Promise<void> {
  const existingRules =
    await browser.declarativeNetRequest.getDynamicRules();

  const ruleIds = existingRules
    .filter(
      (rule) =>
        rule.id >= RULE_ID_START &&
        rule.id < RULE_ID_END,
    )
    .map((rule) => rule.id);

  if (ruleIds.length > 0) {
    await browser.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: ruleIds,
    });
  }
}

/**
 * Activates website restrictions.
 */
export async function enableRestrictions(
  additionalDomains: string[] = [],
): Promise<string[]> {
  const domains = getBlockedDomains(additionalDomains);

  if (domains.length >= RULE_ID_END - RULE_ID_START) {
    throw new Error('Too many blocked domains.');
  }

  const rules = domains.map((domain, index) => ({
    id: RULE_ID_START + index,
    priority: 1,
    action: {
      type: 'block' as const,
    },
    condition: {
      requestDomains: [domain],
      resourceTypes: [...RESOURCE_TYPES],
    },
  }));

  await removeUnloopRules();

  await browser.declarativeNetRequest.updateDynamicRules({
    addRules: rules,
  });

  return domains;
}

/**
 * Deactivates website restrictions.
 */
export async function disableRestrictions(): Promise<void> {
  await removeUnloopRules();
}
