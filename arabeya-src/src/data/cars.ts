// ================= العربيات اللي تقدر تختارها =================
export type BodyType = 'ramses' | 'lanos' | 'lada' | 'shahin' | 'fiat' | 'peugeot' | 'taxi' | 'suzuki' | 'pickup';

export interface CarSpec {
  id: string;
  name: string;
  year: number;
  blurb: string;
  body: BodyType;
  paint: number;
  /** أقصى سرعة م/ث */
  top: number;
  /** العجلة م/ث² */
  acc: number;
  /** الاعتمادية من ٠ لـ ١ (كل ما تعلى الأعطال تقل) */
  rel: number;
  /** التانك باللتر */
  tank: number;
  /** معامل الاستهلاك */
  cons: number;
  /** الوزن النسبي (بيأثر على الزقة) */
  weight: number;
  /** معامل أسعار قطع الغيار */
  parts: number;
  /** ميل الماتور للسخونية */
  heat: number;
  idleRpm: number;
  redline: number;
}

export const CARS: readonly CarSpec[] = [
  { id: 'fiat', name: 'فيات ١٢٨', year: 1983, blurb: 'رخيصة في كل حاجة.. بس بتعطل كتير', body: 'fiat', paint: 0xe2d2a8,
    top: 19, acc: 4.2, rel: .55, tank: 35, cons: .75, weight: .9, parts: .8, heat: 1.15, idleRpm: 820, redline: 5200 },
  { id: 'shahin', name: 'نصر شاهين', year: 1995, blurb: 'صناعة مصرية.. كل قطعة فيها بتتصلّح عند أي ميكانيكي', body: 'shahin', paint: 0x7e1a26,
    top: 21, acc: 4.5, rel: .6, tank: 47, cons: .8, weight: 1.05, parts: .75, heat: 1.1, idleRpm: 820, redline: 5600 },
  { id: 'lada', name: 'لادا ٢١٠٦', year: 1986, blurb: 'بيچ أصلي ودبّابة روسي.. عطشانة بنزين', body: 'lada', paint: 0xe2d4ac,
    top: 20, acc: 4.3, rel: .64, tank: 39, cons: .88, weight: 1.15, parts: .85, heat: 1.05, idleRpm: 780, redline: 5400 },
  { id: 'peugeot', name: 'بيجو ٥٠٤', year: 1987, blurb: 'ملك الطرق زمان.. قطع غيارها غالية', body: 'peugeot', paint: 0xb07a3c,
    top: 21, acc: 4.5, rel: .7, tank: 56, cons: .85, weight: 1.2, parts: 1.2, heat: .95, idleRpm: 760, redline: 5000 },
  { id: 'taxi', name: 'تاكسي أبيض وإسود', year: 1988, blurb: 'شغّال من أيام الأبيض والإسود.. وتعبان زيه', body: 'taxi', paint: 0x1a1a1c,
    top: 19, acc: 4.1, rel: .5, tank: 38, cons: .8, weight: .95, parts: .85, heat: 1.2, idleRpm: 850, redline: 5000 },
  { id: 'lanos', name: 'لانوس', year: 2008, blurb: 'أحدث واحدة في الجراج.. بس الكهربا بتاعتها نكدية', body: 'lanos', paint: 0xc9ccd0,
    top: 23, acc: 5.2, rel: .69, tank: 48, cons: .7, weight: 1.0, parts: 1.1, heat: .95, idleRpm: 800, redline: 6200 },
  { id: 'suzuki', name: 'سوزوكي فان', year: 1999, blurb: 'خفيفة وبتشيل.. وماتورها تحت الكرسي', body: 'suzuki', paint: 0xeeeeea,
    top: 21, acc: 4.8, rel: .66, tank: 40, cons: .7, weight: .85, parts: 1.05, heat: 1.05, idleRpm: 900, redline: 6000 },
  { id: 'ramses', name: 'ميكروباص رمسيس', year: 1979, blurb: 'الصفيح بيقع منه.. بس شيّال وأصيل', body: 'ramses', paint: 0xe9e4d6,
    top: 18, acc: 3.6, rel: .5, tank: 45, cons: .95, weight: 1.4, parts: .75, heat: 1.25, idleRpm: 740, redline: 4400 },
  { id: 'pickup', name: 'نص نقل', year: 1992, blurb: 'تقيلة وبتستحمل.. بس الزقة فيها عذاب', body: 'pickup', paint: 0x2f5d8c,
    top: 18, acc: 3.8, rel: .7, tank: 55, cons: .95, weight: 1.35, parts: 1.1, heat: .95, idleRpm: 760, redline: 4600 },
];

export const PAINTS: readonly number[] = [0xe6dcc2, 0xece9e0, 0x1f1f22, 0xb8302a, 0x8a1c1c, 0x2f4a3a, 0x6f8f5a, 0x3a4a6b, 0x4a6f8f, 0x8fb0c4, 0xd9b44a, 0xc46a2a, 0x9a9a94, 0x5a3a6b];
