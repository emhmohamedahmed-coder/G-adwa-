// ================= حاجات بتتحفظ بين الأدوار: أحسن نتيجة، الإنجازات، الإعدادات =================
import { load, save } from '../core/storage';
import type { Quality } from '../render/engine';

export const ACHIEVEMENTS: Record<string, string> = {
  km1: 'أول كيلو.. البداية دايمًا صعبة',
  km5: '٥ كيلو والعربية لسه ماشية',
  km10: '١٠ كيلو! إنت سواق بجد',
  km25: '٢٥ كيلو.. الأسطى الكبير',
  km50: '٥٠ كيلو.. أسطورة الطريق',
  km100: '١٠٠ كيلو بعربية تعبانة؟! مستحيل',
  push: 'دوّرتها بالزق',
  tow: 'أول مرة الونش يشيلك',
  faults5: 'خمس أعطال وإنت لسه مكمّل',
  clean5: '٥ كيلو من غير ولا مشكلة',
  service: 'عملت صيانة دورية زي الشاطرين',
  rich: 'خلّصت الدور ومعاك أكتر من ٢٠٠٠ جنيه',
};

export interface Settings { quality: Quality; mute: boolean; tilt: boolean; tiltInvert: boolean; cam: 0 | 1 }
export interface Records { best: number; bestCar: string; runs: number; ach: string[] }

const defaultQuality = (): Quality => {
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
  return touch ? (mem >= 6 ? 'medium' : 'low') : 'high';
};

export const settings: Settings = load<Settings>('settings', { quality: defaultQuality(), mute: false, tilt: false, tiltInvert: false, cam: 0 });
export const records: Records = load<Records>('records', { best: 0, bestCar: '', runs: 0, ach: [] });

export const saveSettings = () => save('settings', settings);
export const saveRecords = () => save('records', records);

/** بترجع true لو الإنجاز جديد */
export function unlock(id: string): boolean {
  if (!ACHIEVEMENTS[id] || records.ach.includes(id)) return false;
  records.ach.push(id);
  saveRecords();
  return true;
}
