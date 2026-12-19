import {
  MANDATORY_BLOCKED_DOMAINS,
} from '../constants/blocked-domains';

import { normalizeDomain } from './normalize-domain';

/**
 * Combines mandatory and user-defined
 * blocked websites.
 *
 * Mandatory domains cannot be removed
 * through user preferences.
 */

export function getBlockedDomains(
  additionalDomains: string[],
): string[] {
  const normalizedAdditionalDomains =
    additionalDomains.map(normalizeDomain);

  return [
    ...new Set([
      ...MANDATORY_BLOCKED_DOMAINS,
      ...normalizedAdditionalDomains,
    ]),
  ];
}