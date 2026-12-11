// ================= الأعطال وطرق تصليحها =================
import type { RepairPlace } from './shops';

export type FaultId = 'battery' | 'tire' | 'oil' | 'overheat' | 'starter' | 'belt' | 'plugs' | 'carb' | 'alt'
  | 'exhaust' | 'brakes' | 'clutch' | 'shocks' | 'leak' | 'fuel';

/** إزاي العطل بيأثر على السواقة */
export type FaultEffect = 'stop' | 'slow' | 'noise' | 'heat' | 'weakBrake';

export interface FixOption {
  label: string;
  /** السعر الأساسي (بيتضرب في معامل قطع غيار العربية لو parts) */
  cost: number;
  /** احتمال النجاح */
  ok: number;
  /** لازم تكون في المحل */
  atShop?: boolean;
  /** فيه قطع غيار (أصلي / تقليد) */
  parts?: boolean;
  /** زقة */
  push?: boolean;
  /** حل مؤقت، العطل ممكن يرجع */
  temp?: boolean;
  /** بتستنى وقت */
  wait?: boolean;
  /** بيبرّد الماتور */
  cool?: boolean;
  /** بيستخدم الاستبن */
  spare?: boolean;
  /** جركن بنزين */
  jerry?: boolean;
}

export interface FaultSpec {
  name: string;
  symptom: string;
  place: RepairPlace;
  effects: readonly FaultEffect[];
  /** الوزن في القرعة (صفر = مبيجيش عشوائي) */
  weight: number;
  /** نوع الحتة: كهربا ولا ميكانيكا (بيأثر على عربيات زي اللانوس) */
  kind: 'elec' | 'mech' | 'body';
  steps: readonly string[];
  fixes: readonly FixOption[];
}

export const FAULTS: Record<FaultId, FaultSpec> = {
  battery: { name: 'البطارية نامت', symptom: 'بتلف المفتاح تسمع تك تك تك، ونور التابلوه بيرعش', place: 'elec', effects: ['stop'], weight: 12, kind: 'elec',
    steps: ['فتح الكبوت', 'فك أطراف البطارية', 'شال البطارية وحط التانية', 'ربط الأطراف وجرّب المارش'],
    fixes: [{ label: 'زقة ودوّرها على السكة', cost: 0, ok: .7, push: true, temp: true }, { label: 'شحن البطارية', cost: 150, ok: .85, atShop: true },
      { label: 'بطارية مستعملة', cost: 1200, ok: .9, atShop: true, parts: true }, { label: 'بطارية جديدة بضمان', cost: 2800, ok: 1, atShop: true, parts: true }] },
  tire: { name: 'الكاوتش نام', symptom: 'العربية بتشد يمين، وفيه صوت فشش جاي من العجلة', place: 'tire', effects: ['slow'], weight: 14, kind: 'body',
    steps: ['رفع العربية على الكريك', 'فك الصواميل', 'شال العجلة وصلّحها', 'ركّب العجلة وربط الصواميل'],
    fixes: [{ label: 'ركّب الاستبن بنفسك', cost: 0, ok: 1, spare: true }, { label: 'لحام كاوتش', cost: 75, ok: .85, atShop: true },
      { label: 'كاوتش مستعمل', cost: 650, ok: 1, atShop: true, parts: true }] },
  oil: { name: 'الزيت ناقص', symptom: 'لمبة الزيت منورة أحمر، والماتور بيطقطق وطفى', place: 'fuel', effects: ['stop'], weight: 9, kind: 'mech',
    steps: ['فتح الكبوت', 'قاس الزيت بالسيخ', 'زوّد الزيت', 'قفل الغطا ودوّر'],
    fixes: [{ label: 'زوّد لتر زيت', cost: 350, ok: .85, atShop: true }, { label: 'غيّر الزيت والفلتر', cost: 950, ok: 1, atShop: true }] },
  overheat: { name: 'العربية سخنت', symptom: 'عداد الحرارة في الأحمر، وبخار طالع من الكبوت', place: 'mech', effects: ['stop'], weight: 0, kind: 'mech',
    steps: ['فتح الكبوت والبخار طالع', 'استنى لحد ما بردت', 'غيّر الخرطوم وملا المية', 'جرّب الماتور'],
    fixes: [{ label: 'استنى تبرد وهات مية من الكشك', cost: 20, ok: .85, wait: true, cool: true },
      { label: 'تنضيف الردياتير وتغيير الخرطوم', cost: 450, ok: 1, atShop: true, parts: true, cool: true }] },
  starter: { name: 'المارش باظ', symptom: 'بتلف المفتاح ولا أي صوت، بس النور شغال عادي', place: 'elec', effects: ['stop'], weight: 9, kind: 'elec',
    steps: ['فتح الكبوت', 'فك المارش من تحت', 'فتحه ولفّه', 'ركّبه وجرّب'],
    fixes: [{ label: 'زقة ودوّرها على السكة', cost: 0, ok: .75, push: true, temp: true }, { label: 'لف المارش', cost: 400, ok: .75, atShop: true },
      { label: 'مارش مستعمل', cost: 1100, ok: .9, atShop: true, parts: true }] },
  belt: { name: 'سير المروحة اتقطع', symptom: 'صوت صريخ من قدام، والحرارة بتعلى بسرعة', place: 'mech', effects: ['slow', 'heat'], weight: 8, kind: 'mech',
    steps: ['فتح الكبوت', 'شال السير المقطوع', 'ركّب سير جديد وشدّه', 'جرّب الماتور'],
    fixes: [{ label: 'سير جديد', cost: 220, ok: 1, atShop: true, parts: true }] },
  plugs: { name: 'البوجيهات', symptom: 'العربية بترعش ومش بتسحب خالص', place: 'mech', effects: ['slow'], weight: 9, kind: 'mech',
    steps: ['فتح الكبوت', 'فك البوجيهات بالمفتاح', 'نضّف وغيّر', 'ربط الفيش وجرّب'],
    fixes: [{ label: 'نضّفهم بنفسك بالفرشة', cost: 0, ok: .5, temp: true }, { label: 'طقم بوجيهات جديد', cost: 320, ok: 1, atShop: true, parts: true }] },
  carb: { name: 'الكربراتير غرّق', symptom: 'ريحة بنزين جامدة، والمارش بيلف بس مش بتدور', place: 'mech', effects: ['stop'], weight: 8, kind: 'mech',
    steps: ['فتح الكبوت', 'فك غطا الكربراتير', 'نضّف البزابيز', 'ركّب وظبط الهوا'],
    fixes: [{ label: 'استنى ربع ساعة وجرّب تاني', cost: 0, ok: .55, wait: true }, { label: 'تنضيف الكربراتير', cost: 280, ok: 1, atShop: true }] },
  alt: { name: 'الدينامو', symptom: 'لمبة البطارية منورة، والنور ضعف لحد ما العربية طفت', place: 'elec', effects: ['stop'], weight: 6, kind: 'elec',
    steps: ['فتح الكبوت', 'فك السير والدينامو', 'لفّ الدينامو', 'ركّبه وشحن البطارية'],
    fixes: [{ label: 'زقة لحد الكهربائي', cost: 0, ok: .6, push: true, temp: true }, { label: 'لف الدينامو', cost: 600, ok: .75, atShop: true },
      { label: 'دينامو مستعمل', cost: 1500, ok: .9, atShop: true, parts: true }] },
  exhaust: { name: 'الشكمان وقع', symptom: 'صوت زي الطيارة، وحاجة بتتجر على الأسفلت', place: 'smith', effects: ['noise'], weight: 9, kind: 'body',
    steps: ['نام تحت العربية', 'ركّب الشكمان مكانه', 'لحمه', 'نضّف وقام'],
    fixes: [{ label: 'اربطه بسلك من الكشك', cost: 10, ok: .65, temp: true }, { label: 'لحام الشكمان', cost: 250, ok: 1, atShop: true }] },
  brakes: { name: 'الفرامل', symptom: 'بتدوس فرامل والدواسة بتنزل لتحت على الآخر', place: 'mech', effects: ['slow', 'weakBrake'], weight: 7, kind: 'mech',
    steps: ['رفع العربية', 'فك العجلة', 'غيّر التيل', 'ركّب وزوّد زيت الفرامل'],
    fixes: [{ label: 'تيل فرامل وتزويد زيت', cost: 450, ok: 1, atShop: true, parts: true }] },
  clutch: { name: 'سلك الدبرياج اتقطع', symptom: 'دواسة الدبرياج سايبة ومش عارف تغيّر سرعات', place: 'mech', effects: ['stop'], weight: 7, kind: 'mech',
    steps: ['فتح الكبوت', 'شال السلك المقطوع', 'ركّب سلك جديد', 'ظبط الدواسة'],
    fixes: [{ label: 'سلك دبرياج جديد', cost: 180, ok: 1, atShop: true, parts: true }] },
  shocks: { name: 'المساعد ضرب', symptom: 'العربية بتتنطط زي المركب، وصوت خبط من تحت مع كل مطب', place: 'mech', effects: ['slow'], weight: 6, kind: 'body',
    steps: ['رفع العربية على الكريك', 'فك العجلة', 'فك المساعد القديم', 'ركّب الجديد وربط'],
    fixes: [{ label: 'اربطه بسلك لحد الورشة', cost: 0, ok: .6, temp: true }, { label: 'مساعد مستعمل', cost: 600, ok: 1, atShop: true, parts: true },
      { label: 'طقم مساعدين جديد', cost: 1400, ok: 1, atShop: true, parts: true }] },
  leak: { name: 'الردياتير بيخر', symptom: 'بقعة مية خضرا تحت العربية، والحرارة بتعلى بسرعة', place: 'mech', effects: ['slow', 'heat'], weight: 6, kind: 'mech',
    steps: ['فتح الكبوت', 'دوّر على الخرم', 'لحم الردياتير', 'ملا مية وجرّب'],
    fixes: [{ label: 'حط بيضة في الردياتير (حل بلدي)', cost: 5, ok: .5, temp: true }, { label: 'لحام الردياتير', cost: 350, ok: .9, atShop: true },
      { label: 'ردياتير مستعمل', cost: 900, ok: 1, atShop: true, parts: true }] },
  fuel: { name: 'البنزين خلص', symptom: 'العداد على الصفر، والعربية شرّقت وطفت', place: 'fuel', effects: ['stop'], weight: 0, kind: 'mech',
    steps: [], fixes: [{ label: 'ابعت حد يجيب جركن ٥ لتر', cost: 140, ok: 1, jerry: true }] },
};

export const FAULT_IDS = Object.keys(FAULTS) as FaultId[];
