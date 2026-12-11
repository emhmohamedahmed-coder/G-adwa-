// ================= إعدادات اللعبة (عدّل الأرقام من هنا) =================
// ---------- أنواع بيانات اللعبة ----------
export interface CarDef {
  id: string; n: string; yr: number; d: string; type: string; paint: number;
  /** أقصى سرعة م/ث */ top: number; /** العجلة */ acc: number; /** الاعتمادية ٠..١ */ rel: number;
  tank: number; cons: number; weight: number; parts: number; heat: number; idle: number; redline: number;
}
export interface ShopDef { n: string; names: string[]; bg: string; fg: string; gap: number }
export interface FixDef {
  t: string; cost: number; ok: number;
  at?: number; parts?: number; push?: number; temp?: number; wait?: number; cool?: number; self?: number; spare?: number; jerry?: number;
}
export interface FaultDef {
  n: string; sym: string; place: string; w: number;
  stop?: number; drive?: string; heat?: number; weakBrake?: number; anim?: string; fx?: string; comp?: string;
  steps?: string[]; fix: FixDef[];
}

export const START_MONEY = 5000;      // فلوس البداية
export const FUEL_PRICE = 20;         // سعر لتر البنزين
export const SEG = 40;                // طول قطعة الشارع بالمتر
export const AHEAD = (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) ? 5 : 6;               // عدد القطع اللي بتتبني قدامك
export const SHARE_URL = 'https://www.g-adwa.com/Arabeya-Ta3bana/';          // حط لينك اللعبة هنا عشان يظهر في النتيجة
export const HIT_ARREST_KMH = 25;     // لو خبطت حد بسرعة أعلى من كده يتقبض عليك

// العربيات: type = شكل العربية، paint = اللون
export const CARS: CarDef[] = [
  {id:'ramses', n:'ميكروباص رمسيس', yr:1979, d:'الصفيح بيقع منه.. بس شيّال وأصيل', type:'ramses', paint:0xe9e4d6,
   top:18, acc:3.6, rel:.5, tank:45, cons:.95, weight:1.4, parts:.75, heat:1.25, idle:740, redline:4400},
  {id:'lanos', n:'دايو سييلو', yr:2001, d:'أحدث واحدة في الجراج.. بس الكهربا بتاعتها نكدية', type:'lanos', paint:0xc9ccd0,
   top:23, acc:5.2, rel:.74, tank:48, cons:.7, weight:1.0, parts:1.1, heat:.95, idle:800, redline:6200},
  {id:'lada2106', n:'لادا ٢١٠٧', yr:1986, d:'بيچ أصلي ودبّابة روسي.. عطشانة بنزين', type:'lada', paint:0xe2d4ac,
   top:20, acc:4.3, rel:.64, tank:39, cons:.88, weight:1.15, parts:.85, heat:1.05, idle:780, redline:5400},
  {id:'shahin', n:'نصر شاهين', yr:1995, d:'صناعة مصرية.. كل قطعة فيها بتصلّح عند أي ميكانيكي', type:'shahin', paint:0x7e1a26,
   top:21, acc:4.5, rel:.6, tank:47, cons:.8, weight:1.05, parts:.75, heat:1.1, idle:820, redline:5600},
  {id:'fiat', n:'فيات 128', yr:1983, d:'رخيصة في كل حاجة.. بس بتعطل كتير', type:'fiat', paint:0xe2d2a8,
   top:19, acc:4.2, rel:.55, tank:35, cons:.75, weight:.9, parts:.8, heat:1.15, idle:820, redline:5200},
  {id:'peugeot', n:'بيجو ٥٠٤', yr:1987, d:'ملك الطرق زمان.. قطع غيارها غالية', type:'peugeot', paint:0xb07a3c,
   top:21, acc:4.5, rel:.7, tank:56, cons:.85, weight:1.2, parts:1.2, heat:.95, idle:760, redline:5000},
  {id:'taxi', n:'تاكسي أبيض وإسود', yr:1988, d:'شغّال من أيام الأبيض والإسود.. وتعبان زيه', type:'taxi', paint:0x1a1a1c,
   top:19, acc:4.1, rel:.5, tank:38, cons:.8, weight:.95, parts:.85, heat:1.2, idle:850, redline:5000},
  {id:'suzuki', n:'سوزوكي فان', yr:1999, d:'خفيفة وبتشيل.. وماتورها تحت الكرسي', type:'suzuki', paint:0xeeeeea,
   top:21, acc:4.8, rel:.66, tank:40, cons:.7, weight:.85, parts:1.05, heat:1.05, idle:900, redline:6000},
  {id:'pickup', n:'نص نقل', yr:1992, d:'تقيلة وبتستحمل.. بس الزقة فيها عذاب', type:'pickup', paint:0x2f5d8c,
   top:18, acc:3.8, rel:.7, tank:55, cons:.95, weight:1.35, parts:1.1, heat:.95, idle:760, redline:4600},
  {id:'sport', n:'عربية سبور حديثة', yr:2024, d:'جاية من الخليج هدية.. سريعة ونضيفة، بس أي قطعة فيها بتمن عربية', type:'sport', paint:0xb0121a,
   top:31, acc:7.2, rel:.9, tank:60, cons:.95, weight:.9, parts:2.4, heat:.9, idle:850, redline:7200}
];

export const SHOP: Record<string, ShopDef> = {
  tire:{n:'محل الكاوتش', names:['بنشر وكاوتش الأمانة','كاوتشات عم صبحي','بنشر النصر'], bg:'#ffc928', fg:'#25170c', gap:190},
  mech:{n:'الميكانيكي', names:['ميكانيكي الأسطى سيد','ورشة الحاج رمضان','مركز الإخلاص للصيانة'], bg:'#2a62a8', fg:'#ffffff', gap:200},
  elec:{n:'كهربائي العربيات', names:['كهرباء سيارات عصام','بطاريات النور','كهربائي عربيات الأمل'], bg:'#d7263d', fg:'#ffffff', gap:260},
  smith:{n:'السمكري', names:['سمكرة ولحام أبو علي','سمكرة ودوكو الفتح'], bg:'#2f8f4e', fg:'#ffffff', gap:320},
  fuel:{n:'البنزينة', names:['بنزينة'], bg:'#d7263d', fg:'#ffffff', gap:430}
};
export const OTHER: [string, string, string][] = [['سوبر ماركت البركة','#ffffff','#2f8f4e'],['كشري التحرير','#ffc928','#d7263d'],['حلاق المودة','#25170c','#ffffff'],['موبايلات الأمل','#2a62a8','#ffffff'],['فول وطعمية أبو محمد','#f4e8cd','#25170c'],['صيدلية الشفاء','#2f8f4e','#ffffff'],['عصير قصب','#7bb342','#25170c'],['مكوجي النظافة','#ffffff','#2a62a8'],['أدوات منزلية','#ff8a3d','#25170c'],['حلواني الشرق','#f7c9d6','#8a1538'],['مخبز العيش','#c48a3a','#ffffff']];

// anim: نوع التصليح اللي بيتعمل قدامك — hood = فتح الكبوت، wheel = فك العجلة، rear = تحت الشنطة
export const FAULTS: Record<string, FaultDef> = {
 battery:{n:'البطارية نامت', sym:'بتلف المفتاح تسمع تك تك تك، ونور التابلوه بيرعش', place:'elec', stop:1, w:12, anim:'hood', fx:'spark',
  steps:['فتح الكبوت','فك أطراف البطارية','شال البطارية وحط التانية','ربط الأطراف وجرّب المارش'],
  fix:[{t:'زقة ودوّرها على السكة',cost:0,ok:.7,push:1,temp:1},{t:'شحن البطارية',cost:150,ok:.85,at:1},{t:'بطارية مستعملة',cost:1200,ok:.9,at:1,parts:1},{t:'بطارية جديدة بضمان',cost:2800,ok:1,at:1,parts:1}]},
 tire:{n:'الكاوتش نام', sym:'العربية بتشد يمين، وفيه صوت فشش جاي من العجلة', place:'tire', drive:'slow', w:5, anim:'wheel',
  steps:['رفع العربية على الكريك','فك الصواميل','شال العجلة وصلّحها','ركّب العجلة وربط الصواميل'],
  fix:[{t:'ركّب الاستبن بنفسك',cost:0,ok:1,spare:1,self:1},{t:'لحام كاوتش',cost:75,ok:.85,at:1},{t:'كاوتش مستعمل',cost:650,ok:1,at:1,parts:1}]},
 oil:{n:'الزيت ناقص', sym:'لمبة الزيت منورة أحمر، والماتور بيطقطق وطفى', place:'fuel', stop:1, w:9, anim:'hood',
  steps:['فتح الكبوت','قاس الزيت بالسيخ','زوّد الزيت','قفل الغطا ودوّر'],
  fix:[{t:'زوّد لتر زيت',cost:350,ok:.85,at:1},{t:'غيّر الزيت والفلتر',cost:950,ok:1,at:1}]},
 overheat:{n:'العربية سخنت', sym:'عداد الحرارة في الأحمر، وبخار طالع من الكبوت', place:'mech', stop:1, w:0, anim:'hood', fx:'steam',
  steps:['فتح الكبوت والبخار طالع','استنى لحد ما بردت','غيّر الخرطوم وملا المية','جرّب الماتور'],
  fix:[{t:'استنى تبرد وهات مية من الكشك',cost:20,ok:.85,wait:1,cool:1,self:1},{t:'تنضيف الردياتير وتغيير الخرطوم',cost:450,ok:1,at:1,parts:1}]},
 starter:{n:'المارش باظ', sym:'بتلف المفتاح ولا أي صوت، بس النور شغال عادي', place:'elec', stop:1, w:9, anim:'hood', fx:'spark',
  steps:['فتح الكبوت','فك المارش من تحت','فتحه ولفّه','ركّبه وجرّب'],
  fix:[{t:'زقة ودوّرها على السكة',cost:0,ok:.75,push:1,temp:1},{t:'لف المارش',cost:400,ok:.75,at:1},{t:'مارش مستعمل',cost:1100,ok:.9,at:1,parts:1}]},
 belt:{n:'سير المروحة اتقطع', sym:'صوت صريخ من قدام، والحرارة بتعلى بسرعة', place:'mech', drive:'slow', heat:1, w:8, anim:'hood',
  steps:['فتح الكبوت','شال السير المقطوع','ركّب سير جديد وشدّه','جرّب الماتور'],
  fix:[{t:'سير جديد',cost:220,ok:1,at:1,parts:1}]},
 plugs:{n:'البوجيهات', sym:'العربية بترعش ومش بتسحب خالص', place:'mech', drive:'slow', w:9, anim:'hood', fx:'spark',
  steps:['فتح الكبوت','فك البوجيهات بالمفتاح','نضّف وغيّر','ربط الفيش وجرّب'],
  fix:[{t:'نضّفهم بنفسك بالفرشة',cost:0,ok:.5,temp:1,self:1},{t:'طقم بوجيهات جديد',cost:320,ok:1,at:1,parts:1}]},
 carb:{n:'الكربراتير غرّق', sym:'ريحة بنزين جامدة، والمارش بيلف بس مش بتدور', place:'mech', stop:1, w:8, anim:'hood',
  steps:['فتح الكبوت','فك غطا الكربراتير','نضّف البزابيز','ركّب وظبط الهوا'],
  fix:[{t:'استنى ربع ساعة وجرّب تاني',cost:0,ok:.55,wait:1,self:1},{t:'تنضيف الكربراتير',cost:280,ok:1,at:1}]},
 alt:{n:'الدينامو', sym:'لمبة البطارية منورة، والنور ضعف لحد ما العربية طفت', place:'elec', stop:1, w:6, anim:'hood', fx:'spark',
  steps:['فتح الكبوت','فك السير والدينامو','لفّ الدينامو','ركّبه وشحن البطارية'],
  fix:[{t:'لف الدينامو',cost:600,ok:.75,at:1},{t:'دينامو مستعمل',cost:1500,ok:.9,at:1,parts:1}]},
 exhaust:{n:'الشكمان وقع', sym:'صوت زي الطيارة، وحاجة بتتجر على الأسفلت', place:'smith', drive:'noise', w:9, anim:'rear', fx:'weld',
  steps:['نام تحت العربية','ركّب الشكمان مكانه','لحمه','نضّف وقام'],
  fix:[{t:'اربطه بسلك من الكشك',cost:10,ok:.65,temp:1,self:1},{t:'لحام الشكمان',cost:250,ok:1,at:1}]},
 brakes:{n:'الفرامل', sym:'بتدوس فرامل والدواسة بتنزل لتحت على الآخر', place:'mech', drive:'slow', weakBrake:1, w:7, anim:'wheel',
  steps:['رفع العربية','فك العجلة','غيّر التيل','ركّب وزوّد زيت الفرامل'],
  fix:[{t:'تيل فرامل وتزويد زيت',cost:450,ok:1,at:1,parts:1}]},
 clutch:{n:'سلك الدبرياج اتقطع', sym:'دواسة الدبرياج سايبة ومش عارف تغيّر سرعات', place:'mech', stop:1, w:7, anim:'hood',
  steps:['فتح الكبوت','شال السلك المقطوع','ركّب سلك جديد','ظبط الدواسة'],
  fix:[{t:'سلك دبرياج جديد',cost:180,ok:1,at:1,parts:1}]},
 shocks:{n:'المساعد ضرب', sym:'العربية بتتنطط زي المركب، وصوت خبط من تحت مع كل مطب', place:'mech', drive:'slow', w:6, anim:'wheel', comp:'susp',
  steps:['رفع العربية على الكريك','فك العجلة','فك المساعد القديم','ركّب الجديد وربط'],
  fix:[{t:'اربطه بسلك لحد الورشة',cost:0,ok:.6,temp:1,self:1},{t:'مساعد مستعمل',cost:600,ok:1,at:1,parts:1},{t:'طقم مساعدين جديد',cost:1400,ok:1,at:1,parts:1}]},
 leak:{n:'الردياتير بيخر', sym:'بقعة مية خضرا تحت العربية، والحرارة بتعلى بسرعة', place:'mech', drive:'slow', heat:1, w:6, anim:'hood', comp:'cool',
  steps:['فتح الكبوت','دوّر على الخرم','لحم الردياتير','ملا مية وجرّب'],
  fix:[{t:'حط بيضة في الردياتير (حل بلدي)',cost:5,ok:.5,temp:1,self:1},{t:'لحام الردياتير',cost:350,ok:.9,at:1},{t:'ردياتير مستعمل',cost:900,ok:1,at:1,parts:1}]},
 pump:{n:'طرمبة البنزين ضربت', sym:'العربية بتكح وتقطع، وبعدين طفت ومش راضية تدور', place:'mech', stop:1, w:6, anim:'hood',
  steps:['فتح الكبوت','فك خراطيم البنزين','شال الطرمبة القديمة','ركّب طرمبة وجرّب'],
  fix:[{t:'اخبط عليها بالمفتاح (حل بلدي)',cost:0,ok:.45,temp:1,self:1},{t:'تصليح الطرمبة',cost:350,ok:.8,at:1},{t:'طرمبة جديدة',cost:900,ok:1,at:1,parts:1}]},
 coil:{n:'الموبينة اتحرقت', sym:'العربية طفت فجأة وفيه ريحة سلك محروق', place:'elec', stop:1, w:6, anim:'hood', fx:'spark',
  steps:['فتح الكبوت','فك فيشة الموبينة','ركّب موبينة تانية','جرّب الشرارة'],
  fix:[{t:'موبينة مستعملة',cost:300,ok:.85,at:1,parts:1},{t:'موبينة جديدة',cost:650,ok:1,at:1,parts:1}]},
 fuse:{n:'فيوز ضرب', sym:'التابلوه طفى كله فجأة والعربية وقفت', place:'elec', stop:1, w:6, anim:'hood', fx:'spark',
  steps:['فتح علبة الفيوزات','دوّر على الفيوز المضروب','غيّره','جرّب الكهربا'],
  fix:[{t:'حط سلك مكان الفيوز (خطر)',cost:0,ok:.6,temp:1,self:1},{t:'غيّر الفيوز وشوف القفلة',cost:120,ok:1,at:1}]},
 fan:{n:'مروحة الردياتير واقفة', sym:'الحرارة بتعلى وانت واقف في الزحمة، والمروحة مش بتلف', place:'elec', drive:'slow', heat:1, w:6, anim:'hood',
  steps:['فتح الكبوت','قاس الكهربا على المروحة','غيّر الحساس والريليه','شغّل وجرّب'],
  fix:[{t:'وصّلها على البطارية على طول',cost:0,ok:.55,temp:1,self:1},{t:'حساس وريليه',cost:260,ok:1,at:1,parts:1}]},
 gear:{n:'الفتيس بيطلع', sym:'الفتيس بيطلع لوحده على السرعة التالتة وصوت طحن', place:'mech', drive:'slow', w:5, anim:'hood',
  steps:['فك الكونسول','شال كاوتش الفتيس','ركّب جلب جديدة','ظبط السلك وجرّب'],
  fix:[{t:'امسكه بإيدك وانت سايق',cost:0,ok:.5,temp:1,self:1},{t:'جلب فتيس جديدة',cost:380,ok:1,at:1,parts:1}]},
 cv:{n:'الكبّالن بيطقطق', sym:'طقطقة جامدة من العجلة كل ما تلف الدريكسيون', place:'mech', drive:'noise', w:5, anim:'wheel',
  steps:['رفع العربية','فك العجلة','فك الكبّالن القديم','ركّب الجديد وشحّم'],
  fix:[{t:'كبّالن مستعمل',cost:550,ok:.85,at:1,parts:1},{t:'كبّالن جديد',cost:1200,ok:1,at:1,parts:1}]},
 steer:{n:'زيت الباور خلص', sym:'الدريكسيون بقى تقيل زي الحديد وفيه صوت عويل وانت بتلف', place:'mech', drive:'slow', w:5, anim:'hood',
  steps:['فتح الكبوت','دوّر على التسريب','غيّر الخرطوم','زوّد زيت الباور'],
  fix:[{t:'خرطوم باور وزيت',cost:420,ok:1,at:1,parts:1},{t:'زوّد زيت بس',cost:120,ok:.6,at:1,temp:1}]},
 fender:{n:'الرفرف بيحك في العجلة', sym:'صوت حك وزنّة من قدام مع كل مطب، والرفرف واطي', place:'smith', drive:'noise', w:5, anim:'wheel', fx:'weld',
  steps:['رفع العربية','شد الرفرف لبره','لحم الكانة','دوكو سريع'],
  fix:[{t:'اشده بإيدك وارجع اركب',cost:0,ok:.55,temp:1,self:1},{t:'سمكرة ولحام',cost:300,ok:1,at:1}]},
 lights:{n:'الفوانيس اتحرقت', sym:'الفوانيس الأمامية مش بتنور خالص والدنيا ضلمة', place:'elec', drive:'slow', w:4, anim:'hood',
  steps:['فتح الكبوت','فك اللمبات المحروقة','ركّب لمبات جديدة','ظبط الإضاءة'],
  fix:[{t:'لمبات صيني',cost:90,ok:.8,at:1,parts:1},{t:'لمبات أصلي وفيشة جديدة',cost:260,ok:1,at:1,parts:1}]},
 fuel:{n:'البنزين خلص', sym:'العداد على الصفر، والعربية شرّقت وطفت', place:'fuel', stop:1, w:0,
  fix:[{t:'ابعت حد يجيب جركن ٥ لتر',cost:140,ok:1,jerry:1}]}
};

export const L_HELP=['استنى يا أسطى جاي معاك!','يلا يا رجالة.. هيلا هوب!','شيل الهاند فرامل يا عم!','واحد.. اتنين.. تلاتة!','الله يكون في عونك يا عم','زق جامد يا ابني!','عربيتك دي عايزة تتباع يا باشا','حط إيدك هنا وأنا أزق من ورا'];
export const L_HONK=['بيب بيييب!','ما تزق يا عم بسرعة!','إنت راكن في نص الشارع ليه؟!','وسّع يا أسطى!','يا عم اركن على جنب!'];
export const L_CRASH=['خبطت! السواق نزل واتخانق وخد','خبطة! اتصالحتوا ودفعت','حكّة في الرفرف.. دفعت للراجل'];
export const L_FAHL=['دي محتاجة تتعمل عمرة يا باشا','ده غير إنها محتاجة شوية حاجات كمان','الأسعار غليت يا باشا، الدولار'];
export const L_OK=['دارت يا معلم!','الحمد لله.. اطلع','يلا على بركة الله','زي الفل.. لحد العطل الجاي'];
export const L_MECH=['يا ابني هات المفتاح ١٣','الحتة دي تعبانة خالص','بسيطة إن شاء الله','مين اللي كان بيصلّحلك قبل كده؟!','اصبر عليا شوية'];
