// Negative probe: globalThis.fetch outside services/ — no-restricted-properties.
export function ping(url: string) {
  return globalThis.fetch(url, { method: 'HEAD' });
}
