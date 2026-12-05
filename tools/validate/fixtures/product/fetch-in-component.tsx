// Negative probe: fetch() outside services/ — no-restricted-globals.
export async function loadHints(path: string) {
  const response = await fetch(path);
  return response.json();
}
