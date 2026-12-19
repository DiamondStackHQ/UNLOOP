/**
 * Converts user-provided website input
 * into a normalized domain.
 */

export function normalizeDomain(input: string): string {
  const value = input.trim().toLowerCase();

  if (!value) {
    throw new Error('Domain cannot be empty.');
  }

  let hostname: string;

  try {
    const url = new URL(
      value.includes('://') ? value : `https://${value}`,
    );

    if (
      url.username ||
      url.password ||
      (url.pathname !== '/' && url.pathname !== '') ||
      url.search ||
      url.hash
    ) {
      throw new Error('Please enter a domain without a path.');
    }

    hostname = url.hostname;
  } catch {
    throw new Error('Please enter a valid website domain.');
  }

  if (
    hostname.length > 253 ||
    !hostname.includes('.') ||
    !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
      hostname,
    )
  ) {
    throw new Error('Invalid website domain.');
  }

  return hostname.replace(/^www\./, '');
}