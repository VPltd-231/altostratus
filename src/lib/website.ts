/** Returns a bare hostname ("shop.example.com") or null if the input isn't a usable web address. */
export const normalizeWebsite = (raw: string): string | null => {
  const input = raw.trim();
  if (!input || input.length > 253 || /\s/.test(input)) return null;
  try {
    const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(input);
    const url = new URL(hasScheme ? input : `https://${input}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!/^[a-z\d-]+(\.[a-z\d-]+)+$/.test(host)) return null;
    return host;
  } catch {
    return null;
  }
};
