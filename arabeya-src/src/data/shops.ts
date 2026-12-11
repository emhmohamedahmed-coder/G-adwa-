// ================= المحلات على الطريق =================
export type ShopKind = 'tire' | 'mech' | 'elec' | 'smith' | 'fuel' | 'food' | 'drink' | 'deco';
export type RepairPlace = 'tire' | 'mech' | 'elec' | 'smith' | 'fuel';

export interface ShopStyle { title: string; names: readonly string[]; bg: string; fg: string; /** متوسط المسافة بين كل محل والتاني بالمتر */ gap: number }

export const SHOPS: Record<Exclude<ShopKind, 'deco'>, ShopStyle> = {
  tire:  { title: 'محل الكاوتش', names: ['بنشر وكاوتش الأمانة', 'كاوتشات عم صبحي', 'بنشر النصر'], bg: '#ffc928', fg: '#25170c', gap: 380 },
  mech:  { title: 'الميكانيكي', names: ['ميكانيكي الأسطى سيد', 'ورشة الحاج رمضان', 'مركز الإخلاص للصيانة'], bg: '#2a62a8', fg: '#ffffff', gap: 420 },
  elec:  { title: 'كهربائي العربيات', names: ['كهرباء سيارات عصام', 'بطاريات النور', 'كهربائي عربيات الأمل'], bg: '#d7263d', fg: '#ffffff', gap: 520 },
  smith: { title: 'السمكري', names: ['سمكرة ولحام أبو علي', 'سمكرة ودوكو الفتح'], bg: '#2f8f4e', fg: '#ffffff', gap: 650 },
  fuel:  { title: 'البنزينة', names: ['بنزينة التعاون', 'بنزينة وطنية', 'بنزينة مصر'], bg: '#d7263d', fg: '#ffffff', gap: 900 },
  food:  { title: 'أكل', names: ['كشري التحرير', 'فول وطعمية أبو محمد', 'مخبز العيش', 'حلواني الشرق'], bg: '#ffc928', fg: '#8a1538', gap: 300 },
  drink: { title: 'مشروبات', names: ['عصير قصب', 'كشك الحاج عبده', 'سوبر ماركت البركة'], bg: '#7bb342', fg: '#25170c', gap: 260 },
};

export const DECO_SHOPS: readonly [string, string, string][] = [
  ['حلاق المودة', '#25170c', '#ffffff'], ['موبايلات الأمل', '#2a62a8', '#ffffff'], ['صيدلية الشفاء', '#2f8f4e', '#ffffff'],
  ['مكوجي النظافة', '#ffffff', '#2a62a8'], ['أدوات منزلية', '#ff8a3d', '#25170c'], ['قهوة الصحاب', '#5a3a1a', '#ffc928'],
];

/** المنتجات اللي بتتباع في محلات الأكل والشرب والبنزينة */
export interface Product { name: string; price: number; hunger?: number; thirst?: number; toilet?: number }

export const MENU: Record<'food' | 'drink' | 'fuel', readonly Product[]> = {
  food: [
    { name: 'طبق كشري', price: 45, hunger: 55, thirst: -8 },
    { name: 'سندوتشين فول وطعمية', price: 25, hunger: 35 },
    { name: 'رغيف عيش وجبنة', price: 15, hunger: 18 },
  ],
  drink: [
    { name: 'كوباية قصب', price: 15, thirst: 40, toilet: -10 },
    { name: 'إزازة مية', price: 10, thirst: 30, toilet: -8 },
    { name: 'شاي في الكشك', price: 10, thirst: 15, toilet: -5 },
  ],
  fuel: [
    { name: 'إزازة مية من الماركت', price: 12, thirst: 30, toilet: -8 },
    { name: 'باكو بسكوت', price: 15, hunger: 15 },
    { name: 'دخول الحمّام', price: 5, toilet: 100 },
  ],
};
