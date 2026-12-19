/**
 * JOB1838 Phase 2 — instrument catalog seed (idempotent upsert by `kind`).
 *
 * Instruments are public-domain constructs:
 *  - RIASEC / Holland career interests (original item wording, 30 items)
 *  - IPIP Big Five (public-domain IPIP item wording, 25 items)
 *
 * Non-clinical by design: scores are descriptive, interpretation requires a
 * qualified specialist (PRD human-in-the-loop rule). Run: `prisma db seed`.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const url =
  process.env.MIGRATION_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgresql://job1838:job1838_dev@localhost:5432/job1838';
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const L = (fa, en, hy) => ({ fa, en, hy });

const DISCLAIMER = L(
  'این ابزار توصیفی و غیربالینی است؛ تشخیص روان‌شناختی نیست. تفسیر نتیجه باید توسط متخصص انجام شود. نتیجه بدون رضایت صریح شما برای تبلیغات، قیمت‌گذاری یا در اختیار کارفرما قرار نمی‌گیرد.',
  'This instrument is descriptive and non-clinical; it is not a psychological diagnosis. Interpretation requires a qualified specialist. Without your explicit consent, results are never used for advertising, pricing, or shared with employers.',
  'Այս գործիքը նկարագրական է և ոչ կլինիկական. այն հոգեբանական ախտորոշում չէ։ Արդյունքի մեկնաբանումը պահանջում է որակավորված մասնագետ։ Առանց ձեր հստակ համաձայնության՝ արդյունքները չեն օգտագործվում գովազդի, գնագոյացման համար և չեն փոխանցվում գործատուներին։',
);

const LIKERT = {
  min: 1,
  max: 5,
  labels: L(
    ['کاملاً مخالفم', 'مخالفم', 'نظری ندارم', 'موافقم', 'کاملاً موافقم'],
    ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
    ['Բոլորովին համաձայն չեմ', 'Համաձայն չեմ', 'Չեզոք', 'Համաձայն եմ', 'Լիովին համաձայն եմ'],
  ),
};

const item = (id, fa, en, hy) => ({ id, text: L(fa, en, hy) });

/* ---------------- RIASEC (Holland career interests) ---------------- */

const riasecItems = [
  item('r1', 'از تعمیر دستگاه‌های مکانیکی لذت می‌برم.', 'I enjoy repairing mechanical devices.', 'Հաճույքով եմ վերանորոգում մեխանիկական սարքերը։'),
  item('r2', 'کار با ابزار و ماشین‌آلات را دوست دارم.', 'I like working with tools and machinery.', 'Սիրում եմ աշխատել գործիքներով և մեքենաներով։'),
  item('r3', 'ساختن چیزها با دست را ترجیح می‌دهم.', 'I prefer building things with my hands.', 'Նախընտրում եմ բաներ կառուցել ձեռքերովս։'),
  item('r4', 'از کار فیزیکی در فضای باز لذت می‌برم.', 'I enjoy outdoor physical work.', 'Հաճույքով եմ կատարում ֆիզիկական աշխատանք բացօթյա։'),
  item('r5', 'مونتاژ کیت‌های الکترونیکی را دوست دارم.', 'I like assembling electronic kits.', 'Սիրում եմ հավաքել էլեկտրոնային հավաքածուներ։'),
  item('i1', 'از حل مسائل پیچیده ریاضی لذت می‌برم.', 'I enjoy solving complex mathematical problems.', 'Հաճույքով եմ լուծում բարդ մաթեմատիկական խնդիրներ։'),
  item('i2', 'انجام آزمایش‌های علمی را دوست دارم.', 'I like conducting scientific experiments.', 'Սիրում եմ գիտական փորձեր կատարել։'),
  item('i3', 'از تحلیل داده‌ها برای یافتن الگوها لذت می‌برم.', 'I enjoy analyzing data to find patterns.', 'Հաճույքով եմ վերլուծում տվյալներ՝ օրինաչափություններ գտնելու համար։'),
  item('i4', 'خواندن درباره کشفیات علمی را دوست دارم.', 'I like reading about scientific discoveries.', 'Սիրում եմ կարդալ գիտական հայտնագործությունների մասին։'),
  item('i5', 'از پژوهش درباره چگونگی کارکرد چیزها لذت می‌برم.', 'I enjoy researching how things work.', 'Հաճույքով եմ ուսումնասիրում, թե ինչպես են բաներն աշխատում։'),
  item('a1', 'از طراحی چیدمان‌های بصری لذت می‌برم.', 'I enjoy designing visual layouts.', 'Հաճույքով եմ ձևավորում տեսողական դասավորություններ։'),
  item('a2', 'نوشتن داستان یا شعر را دوست دارم.', 'I like writing stories or poetry.', 'Սիրում եմ պատմվածքներ կամ բանաստեղծություններ գրել։'),
  item('a3', 'نواختن ساز را لذت می‌برم.', 'I enjoy playing a musical instrument.', 'Հաճույքով եմ երաժշտական գործիք նվագում։'),
  item('a4', 'بیان ایده‌ها از طریق هنر را دوست دارم.', 'I like expressing ideas through art.', 'Սիրում եմ գաղափարներն արտահայտել արվեստի միջոցով։'),
  item('a5', 'از طوفان فکری خلاقانه بدون محدودیت لذت می‌برم.', 'I enjoy creative brainstorming without limits.', 'Հաճույքով եմ մասնակցում ստեղծագործական ազատ մտագրոհի։'),
  item('s1', 'از آموزش مهارت‌های جدید به دیگران لذت می‌برم.', 'I enjoy teaching others new skills.', 'Հաճույքով եմ ուրիշներին նոր հմտություններ սովորեցնում։'),
  item('s2', 'کمک به مردم برای حل مشکلات شخصی را دوست دارم.', 'I like helping people solve personal problems.', 'Սիրում եմ օգնել մարդկանց լուծել անձնական խնդիրները։'),
  item('s3', 'از داوطلبی در کارهای اجتماعی لذت می‌برم.', 'I enjoy volunteering in community work.', 'Հաճույքով եմ կամավորական աշխատանք կատարում համայնքում։'),
  item('s4', 'مراقبت از بیماران را دوست دارم.', 'I like caring for people who are ill.', 'Սիրում եմ խնամել հիվանդներին։'),
  item('s5', 'از راهنمایی یادگیری کودکان لذت می‌برم.', 'I enjoy guiding children’s learning.', 'Հաճույքով եմ ուղղորդում երեխաների ուսուցումը։'),
  item('e1', 'از متقاعد کردن دیگران برای پذیرش ایده‌هایم لذت می‌برم.', 'I enjoy persuading people to adopt my ideas.', 'Հաճույքով եմ համոզում մարդկանց ընդունել գաղափարներս։'),
  item('e2', 'هدایت تیم‌ها به سوی هدف را دوست دارم.', 'I like leading teams toward a goal.', 'Սիրում եմ թիմերը առաջնորդել դեպի նպատակը։'),
  item('e3', 'از فروش محصول یا خدمات لذت می‌برم.', 'I enjoy selling products or services.', 'Հաճույքով եմ վաճառում ապրանքներ կամ ծառայություններ։'),
  item('e4', 'مذاکره تجاری را دوست دارم.', 'I like negotiating business deals.', 'Սիրում եմ բանակցել գործարար գործարքների շուրջ։'),
  item('e5', 'از به‌عهده گرفتن رهبری در پروژه‌های گروهی لذت می‌برم.', 'I enjoy taking charge in group projects.', 'Հաճույքով եմ ստանձնում ղեկավարությունը խմբային նախագծերում։'),
  item('c1', 'از نگهداری سوابق دقیق لذت می‌برم.', 'I enjoy keeping detailed records.', 'Հաճույքով եմ վարում մանրամասն գրառումներ։'),
  item('c2', 'سازماندهی منظم فایل‌ها و داده‌ها را دوست دارم.', 'I like organizing files and data systematically.', 'Սիրում եմ համակարգված դասավորել փաստաթղթերն ու տվյալները։'),
  item('c3', 'از کار با صفحه‌گسترده و بودجه لذت می‌برم.', 'I enjoy working with spreadsheets and budgets.', 'Հաճույքով եմ աշխատում աղյուսակների և բյուջեների հետ։'),
  item('c4', 'پیروی از رویه‌های شفاف را دوست دارم.', 'I like following clear procedures.', 'Սիրում եմ հետևել հստակ ընթացակարգերին։'),
  item('c5', 'از بررسی اسناد برای یافتن خطا لذت می‌برم.', 'I enjoy checking documents for accuracy.', 'Հաճույքով եմ ստուգում փաստաթղթերը՝ սխալներ գտնելու համար։'),
];

const riasecScales = [
  {
    key: 'R', label: L('واقع‌گرا (فنی و عملی)', 'Realistic (hands-on & technical)', 'Իրատեսական (գործնական և տեխնիկական)'),
    items: ['r1', 'r2', 'r3', 'r4', 'r5'], reverse: [],
    careers: L('مهندسی، فنی و ساخت', 'Engineering, trades & manufacturing', 'Ճարտարագիտություն, տեխնիկա և արտադրություն'),
  },
  {
    key: 'I', label: L('جستجوگر (تحلیلی و علمی)', 'Investigative (analytical & scientific)', 'Հետազոտական (վերլուծական և գիտական)'),
    items: ['i1', 'i2', 'i3', 'i4', 'i5'], reverse: [],
    careers: L('پژوهش، تحلیل داده و علوم', 'Research, data analytics & science', 'Հետազոտություն, տվյալների վերլուծություն և գիտություն'),
  },
  {
    key: 'A', label: L('هنری (خلاق و بیانگر)', 'Artistic (creative & expressive)', 'Արվեստագիտական (ստեղծագործական)'),
    items: ['a1', 'a2', 'a3', 'a4', 'a5'], reverse: [],
    careers: L('طراحی، محتوا و رسانه', 'Design, content & media', 'Ձևավորում, բովանդակություն և մեդիա'),
  },
  {
    key: 'S', label: L('اجتماعی (یاری‌رسان و آموزشی)', 'Social (helping & teaching)', 'Սոցիալական (օգնող և ուսուցանող)'),
    items: ['s1', 's2', 's3', 's4', 's5'], reverse: [],
    careers: L('آموزش، مشاوره و مراقبت', 'Education, counseling & care', 'Կրթություն, խորհրդատվություն և խնամք'),
  },
  {
    key: 'E', label: L('متهور (رهبری و اقناع)', 'Enterprising (leading & persuading)', 'Ձեռներեց (առաջնորդող և համոզող)'),
    items: ['e1', 'e2', 'e3', 'e4', 'e5'], reverse: [],
    careers: L('فروش، مدیریت و توسعه بازار', 'Sales, management & business development', 'Վաճառք, կառավարում և բիզնեսի զարգացում'),
  },
  {
    key: 'C', label: L('قراردادی (نظم و داده)', 'Conventional (organizing & data)', 'Պայմանական (կազմակերպող և տվյալային)'),
    items: ['c1', 'c2', 'c3', 'c4', 'c5'], reverse: [],
    careers: L('مالی، اداری و عملیات', 'Finance, administration & operations', 'Ֆինանսներ, վարչարարություն և գործառնություններ'),
  },
];

/* ---------------- IPIP Big Five (public-domain items) ---------------- */

const bigfiveItems = [
  item('e1', 'من روح و جان مهمانی‌ها هستم.', 'Am the life of the party.', 'Ես երեկույթի հոգին եմ։'),
  item('e2', 'در کنار مردم احساس راحتی می‌کنم.', 'Feel comfortable around people.', 'Մարդկանց կողքին ինձ հարմարավետ եմ զգում։'),
  item('e3', 'سر صحبت را باز می‌کنم.', 'Start conversations.', 'Զրույցներ եմ սկսում։'),
  item('e4', 'دوست ندارم توجه‌ها را به خودم جلب کنم.', 'Don’t like to draw attention to myself.', 'Չեմ սիրում ուշադրություն հրավիրել ինձ վրա։'),
  item('e5', 'در کنار غریبه‌ها ساکتم.', 'Am quiet around strangers.', 'Անծանոթների կողքին լռակյաց եմ։'),
  item('a1', 'به مردم علاقه‌مندم.', 'Am interested in people.', 'Հետաքրքրված եմ մարդկանցով։'),
  item('a2', 'با احساسات دیگران همدلی می‌کنم.', 'Sympathize with others’ feelings.', 'Կիսում եմ ուրիշների զգացմունքները։'),
  item('a3', 'قلب مهربانی دارم.', 'Have a soft heart.', 'Բարի սիրտ ունեմ։'),
  item('a4', 'چندان به دیگران علاقه‌مند نیستم.', 'Am not really interested in others.', 'Իրականում շատ չեմ հետաքրքրվում ուրիշներով։'),
  item('a5', 'به مردم توهین می‌کنم.', 'Insult people.', 'Վիրավորում եմ մարդկանց։'),
  item('c1', 'همیشه آماده‌ام.', 'Am always prepared.', 'Միշտ պատրաստ եմ։'),
  item('c2', 'به جزئیات توجه می‌کنم.', 'Pay attention to details.', 'Ուշադրություն եմ դարձնում մանրամասներին։'),
  item('c3', 'کارها را فوراً انجام می‌دهم.', 'Get chores done right away.', 'Գործերն անմիջապես անում եմ։'),
  item('c4', 'وسایلم را نامرتب رها می‌کنم.', 'Leave my belongings around.', 'Իրերս թափթփված եմ թողնում։'),
  item('c5', 'از زیر بار وظایفم شانه خالی می‌کنم.', 'Shirk my duties.', 'Խուսափում եմ պարտականություններիցս։'),
  item('n1', 'به‌راحتی دچار استرس می‌شوم.', 'Get stressed out easily.', 'Հեշտությամբ սթրես եմ ապրում։'),
  item('n2', 'نگران چیزها می‌شوم.', 'Worry about things.', 'Անհանգստանում եմ տարբեր բաների համար։'),
  item('n3', 'به‌راحتی آشفته می‌شوم.', 'Am easily disturbed.', 'Հեշտությամբ խռովվում եմ։'),
  item('n4', 'بیشتر اوقات آرامم.', 'Am relaxed most of the time.', 'Մեծ մասամբ հանգիստ եմ։'),
  item('n5', 'به‌ندرت احساس غمگینی می‌کنم.', 'Seldom feel blue.', 'Հազվադեպ եմ տխուր զգում։'),
  item('o1', 'تخیل زنده‌ای دارم.', 'Have a vivid imagination.', 'Վառ երևակայություն ունեմ։'),
  item('o2', 'ایده‌های عالی دارم.', 'Have excellent ideas.', 'Հիանալի գաղափարներ ունեմ։'),
  item('o3', 'چیزها را سریع می‌فهمم.', 'Am quick to understand things.', 'Արագ եմ հասկանում բաները։'),
  item('o4', 'در فهم ایده‌های انتزاعی مشکل دارم.', 'Have difficulty understanding abstract ideas.', 'Դժվարանում եմ հասկանալ վերացական գաղափարները։'),
  item('o5', 'به ایده‌های انتزاعی علاقه‌ای ندارم.', 'Am not interested in abstract ideas.', 'Չեմ հետաքրքրվում վերացական գաղափարներով։'),
];

const bigfiveScales = [
  { key: 'O', label: L('گشودگی به تجربه', 'Openness to experience', 'Բացություն փորձի նկատմամբ'), items: ['o1', 'o2', 'o3', 'o4', 'o5'], reverse: ['o4', 'o5'] },
  { key: 'C', label: L('وظیفه‌شناسی', 'Conscientiousness', 'Բարեխղճություն'), items: ['c1', 'c2', 'c3', 'c4', 'c5'], reverse: ['c4', 'c5'] },
  { key: 'E', label: L('برون‌گرایی', 'Extraversion', 'Արտադարձություն'), items: ['e1', 'e2', 'e3', 'e4', 'e5'], reverse: ['e4', 'e5'] },
  { key: 'A', label: L('توافق‌پذیری', 'Agreeableness', 'Համաձայնողականություն'), items: ['a1', 'a2', 'a3', 'a4', 'a5'], reverse: ['a4', 'a5'] },
  { key: 'N', label: L('حساسیت هیجانی', 'Emotional sensitivity', 'Հուզական զգայունություն'), items: ['n1', 'n2', 'n3', 'n4', 'n5'], reverse: ['n4', 'n5'] },
];

const INSTRUMENTS = [
  {
    kind: 'RIASEC',
    title: 'ارزیابی رغبت‌های شغلی (هالند)',
    description: L(
      '۳۰ گویه درباره فعالیت‌هایی که از آن‌ها لذت می‌برید. شش بعد رغبت شغلی شما را می‌سنجد و کد سه‌حرفی هالند و مسیرهای شغلی متناسب را پیشنهاد می‌دهد.',
      '30 items about activities you enjoy. Measures your six career-interest dimensions and suggests your three-letter Holland code and matching career paths.',
      '30 կետ այն գործունեության մասին, որից հաճույք եք ստանում։ Չափում է ձեր կարիերայի հետաքրքրության վեց չափումները և առաջարկում Հոլանդի եռատառ կոդը և համապատասխան մասնագիտական ուղիները։',
    ),
    estimatedMinutes: 8,
    definition: {
      version: 1,
      output: 'holland',
      likert: LIKERT,
      disclaimer: DISCLAIMER,
      items: riasecItems,
      scales: riasecScales,
    },
  },
  {
    kind: 'IPIP_BIG5',
    title: 'پنج عامل شخصیت (IPIP)',
    description: L(
      '۲۵ گویه از مجموعه عمومی IPIP. پنج بعد شخصیت را به‌صورت توصیفی می‌سنجد؛ برای توسعه فردی و گفت‌وگو با مشاور، نه تشخیص بالینی.',
      '25 public-domain IPIP items. Describes your five personality dimensions for personal development and counseling conversations — not a clinical diagnosis.',
      '25 հանրային IPIP կետ։ Նկարագրում է ձեր անձի հինգ չափումները անձնական զարգացման և խորհրդատվական զրույցների համար՝ ոչ կլինիկական ախտորոշում։',
    ),
    estimatedMinutes: 6,
    definition: {
      version: 1,
      output: 'bigfive',
      likert: LIKERT,
      disclaimer: DISCLAIMER,
      items: bigfiveItems,
      scales: bigfiveScales,
    },
  },
];

for (const inst of INSTRUMENTS) {
  await prisma.assessment.upsert({
    where: { kind: inst.kind },
    update: {
      title: inst.title,
      description: inst.description,
      definition: inst.definition,
      version: inst.definition.version,
      estimatedMinutes: inst.estimatedMinutes,
      isActive: true,
    },
    create: {
      kind: inst.kind,
      title: inst.title,
      description: inst.description,
      definition: inst.definition,
      version: inst.definition.version,
      estimatedMinutes: inst.estimatedMinutes,
    },
  });
  console.log(`seeded instrument: ${inst.kind} (${inst.definition.items.length} items)`);
}

/* ------------------------------------------------------------------ */
/* Optional demo data (SEED_DEMO_DATA=true): a demo employer and four  */
/* clearly-marked SAMPLE job ads so the public feed is alive in demos. */
/* Idempotent; never creates real-looking unmarked listings.           */
/* ------------------------------------------------------------------ */
if (process.env.SEED_DEMO_DATA === 'true') {
  const { hash } = await import('@node-rs/argon2');
  const demoEmail = 'demo-employer@job1838.local';
  const org =
    (await prisma.organization.findFirst({ where: { name: 'شرکت نمونه JOB1838 (دمو)' } })) ??
    (await prisma.organization.create({ data: { name: 'شرکت نمونه JOB1838 (دمو)' } }));
  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      passwordHash: await hash('Demo1838!'),
      fullName: 'کارفرمای نمونه (دمو)',
      roles: ['EMPLOYER'],
    },
  });
  const employer = await prisma.employer.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, organizationId: org.id },
  });

  const DEMO_JOBS = [
    {
      title: 'مدیر فروش (نمونه)',
      description: 'مدیریت تیم فروش و توسعه بازار — آگهی نمونه برای نمایش سامانه. حداقل ۲ سال سابقه فروش.',
      city: 'تهران', employmentType: 'FULL_TIME', salaryMin: 30_000_000, salaryMax: 50_000_000, currency: 'IRR',
    },
    {
      title: 'توسعه‌دهنده فرانت‌اند (نمونه)',
      description: 'React و TypeScript — آگهی نمونه برای نمایش سامانه. آشنا با Next.js و طراحی RTL.',
      city: 'تهران', employmentType: 'REMOTE', salaryMin: 25_000_000, salaryMax: 45_000_000, currency: 'IRR',
    },
    {
      title: 'کارشناس منابع انسانی (نمونه)',
      description: 'جذب و استخدام و توسعه سازمانی — آگهی نمونه برای نمایش سامانه.',
      city: 'اصفهان', employmentType: 'FULL_TIME', salaryMin: 18_000_000, salaryMax: 28_000_000, currency: 'IRR',
    },
    {
      title: 'حسابدار (نمونه)',
      description: 'حسابداری مالی و گزارش‌دهی — آگهی نمونه برای نمایش سامانه.',
      city: 'ایروان', employmentType: 'PART_TIME', salaryMin: 300_000, salaryMax: 450_000, currency: 'AMD',
    },
  ];
  for (const j of DEMO_JOBS) {
    const existing = await prisma.job.findFirst({ where: { title: j.title, employerId: employer.id } });
    if (!existing) {
      await prisma.job.create({
        data: { ...j, employerId: employer.id, organizationId: org.id, status: 'OPEN', publishedAt: new Date() },
      });
      console.log(`seeded demo job: ${j.title}`);
    }
  }
  console.log('demo employer login: demo-employer@job1838.local / Demo1838!');
}

await prisma.$disconnect();