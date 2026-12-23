/** Per-browser convenience only. The site works the same when storage is blocked. */
export function load<T extends object>(key: string, fallback: T): T {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    return saved && typeof saved === 'object' ? { ...fallback, ...saved } : fallback
  } catch { return fallback }
}
export function save(key: string, value: object) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage is unavailable */ }
}
export function clear(key: string) {
  try { localStorage.removeItem(key) } catch { /* storage is unavailable */ }
}
