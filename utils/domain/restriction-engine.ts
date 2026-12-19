
import { browser } from 'wxt/browser';

import { getBlockedDomains } from './get-blocked-domains';

const RULE_ID_START = 1000;
const RULE_ID_END = 20000;

const BLOCK_PAGE = '/blocked.html';

const BLOCKED_RESOURCE_TYPES = [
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

export async function enableRestrictions(
  additionalDomains: string[] = [],
): Promise<string[]> {
  const domains = getBlockedDomains(additionalDomains);

  if (domains.length * 2 >= RULE_ID_END - RULE_ID_START) {
    throw new Error('Too many blocked domains.');
  }

  const rules = domains.flatMap((domain, index) => {
    const redirectRuleId = RULE_ID_START + index * 2;
    const blockRuleId = redirectRuleId + 1;

    return [
      {
        id: redirectRuleId,
        priority: 2,
        action: {
          type: 'redirect' as const,
          redirect: {
            extensionPath: BLOCK_PAGE,
          },
        },
        condition: {
          requestDomains: [domain],
          resourceTypes: ['main_frame' as const],
        },
      },
      {
        id: blockRuleId,
        priority: 1,
        action: {
          type: 'block' as const,
        },
        condition: {
          requestDomains: [domain],
          resourceTypes: [...BLOCKED_RESOURCE_TYPES],
        },
      },
    ];
  });

  await removeUnloopRules();

  await browser.declarativeNetRequest.updateDynamicRules({
    addRules: rules,
  });

  return domains;
}

export async function disableRestrictions(): Promise<void> {
  await removeUnloopRules();
}
