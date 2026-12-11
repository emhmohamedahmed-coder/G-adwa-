// تخزين آمن في المتصفح (لو التخزين مقفول اللعبة تفضل شغالة)
const PREFIX = 'arabeya9:';
export function load<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : { ...fallback, ...JSON.parse(raw) } as T;
  } catch { return fallback; }
}
export function save(key: string, value: unknown): void {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* مفيش مساحة أو وضع خاص */ }
}
