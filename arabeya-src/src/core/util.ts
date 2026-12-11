export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** تقريب ناعم مستقل عن الفريم ريت */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (t: number) => t * t * (3 - 2 * t);

const nf0 = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** أرقام عربي */
export const fmt = (n: number) => nf0.format(Math.round(n));
export const fmt1 = (n: number) => nf1.format(n);
export const fmt2 = (n: number) => nf2.format(n);
export const money = (n: number) => `${fmt(n)} جنيه`;
export const clock = (minutes: number) => {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = m % 60, h12 = h % 12 || 12;
  return `${fmt(h12)}:${nf0.format(mm).padStart(2, '٠')} ${h < 12 ? 'ص' : 'م'}`;
};
