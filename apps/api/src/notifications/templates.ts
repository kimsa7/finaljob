import type { ApplicationStatus, Locale } from '../generated/prisma/client.js';

export const NOTIFICATION_TEMPLATES = [
  'welcome',
  'application_submitted',
  'application_status',
  'new_application',
  'job_published',
  'assessment_reviewed',
  'counseling_scheduled',
  'counseling_completed',
] as const;
export type NotificationTemplate = (typeof NOTIFICATION_TEMPLATES)[number];

interface Rendered {
  title: string;
  body: string;
}

const STATUS_LABELS: Record<Locale, Record<ApplicationStatus, string>> = {
  fa: {
    SUBMITTED: 'ثبت شده',
    SCREENING: 'بررسی اولیه',
    REFERRED: 'ارجاع شده',
    INTERVIEW: 'مصاحبه',
    OFFER: 'پیشنهاد',
    HIRED: 'استخدام',
    REJECTED: 'رد شده',
    WITHDRAWN: 'انصراف',
  },
  en: {
    SUBMITTED: 'Submitted',
    SCREENING: 'Screening',
    REFERRED: 'Referred',
    INTERVIEW: 'Interview',
    OFFER: 'Offer',
    HIRED: 'Hired',
    REJECTED: 'Rejected',
    WITHDRAWN: 'Withdrawn',
  },
  hy: {
    SUBMITTED: 'Գրանցված',
    SCREENING: 'Սքրինինգ',
    REFERRED: 'Ուղղորդված',
    INTERVIEW: 'Հարցազրույց',
    OFFER: 'Առաջարկ',
    HIRED: 'Ընդունված',
    REJECTED: 'Մերժված',
    WITHDRAWN: 'Հետ կանչված',
  },
};

const TEMPLATES: Record<NotificationTemplate, Record<Locale, Rendered>> = {
  welcome: {
    fa: {
      title: 'به JOB1838 خوش آمدید',
      body: '{name} عزیز، حساب شما ساخته شد. از کشف استعداد تا رشد شغلی، در کنار شما هستیم.',
    },
    en: {
      title: 'Welcome to JOB1838',
      body: 'Dear {name}, your account is ready. From talent discovery to career growth, we are with you.',
    },
    hy: {
      title: 'Բարի գալուստ JOB1838',
      body: 'Հարգելի {name}, ձեր հաշիվը պատրաստ է։ Տաղանդի բացահայտումից մինչև մասնագիտական աճ՝ մենք ձեր կողքին ենք։',
    },
  },
  application_submitted: {
    fa: {
      title: 'درخواست شما ثبت شد',
      body: 'درخواست استخدام شما برای «{job}» در «{org}» ثبت شد.',
    },
    en: {
      title: 'Application submitted',
      body: 'Your application for "{job}" at "{org}" was submitted.',
    },
    hy: {
      title: 'Դիմումը գրանցվեց',
      body: '«{org}»-ում «{job}»-ի համար ձեր դիմումը գրանցվեց։',
    },
  },
  application_status: {
    fa: {
      title: 'وضعیت درخواست به‌روزرسانی شد',
      body: 'درخواست شما برای «{job}» به وضعیت «{status}» تغییر کرد.',
    },
    en: {
      title: 'Application status updated',
      body: 'Your application for "{job}" moved to "{status}".',
    },
    hy: {
      title: 'Դիմումի կարգավիճակը թարմացվեց',
      body: '«{job}»-ի համար ձեր դիմումը տեղափոխվեց «{status}»։',
    },
  },
  new_application: {
    fa: {
      title: 'متقاضی جدید',
      body: 'برای آگهی «{job}» یک درخواست استخدام جدید ثبت شد.',
    },
    en: {
      title: 'New applicant',
      body: 'A new application was submitted for your job "{job}".',
    },
    hy: {
      title: 'Նոր դիմորդ',
      body: 'Ձեր «{job}» աշխատանքի համար նոր դիմում է գրանցվել։',
    },
  },
  job_published: {
    fa: {
      title: 'آگهی منتشر شد',
      body: 'آگهی «{job}» منتشر شد و در معرض دید کارجویان است.',
    },
    en: {
      title: 'Job published',
      body: 'Your job "{job}" is now live and visible to candidates.',
    },
    hy: {
      title: 'Աշխատանքը հրապարակվեց',
      body: 'Ձեր «{job}» աշխատանքը այժմ տեսանելի է թեկնածուներին։',
    },
  },
  assessment_reviewed: {
    fa: {
      title: 'گزارش ارزیابی شما آماده است',
      body: 'نتیجه ارزیابی «{instrument}» توسط کارشناس بررسی و تأیید شد. گزارش تفسیری در پنل شما موجود است.',
    },
    en: {
      title: 'Your assessment report is ready',
      body: 'Your "{instrument}" result was reviewed and signed by a specialist. The interpretive report is available in your portal.',
    },
    hy: {
      title: 'Ձեր գնահատման հաշվետվությունը պատրաստ է',
      body: '«{instrument}»-ի արդյունքը ստուգվել և ստորագրվել է մասնագետի կողմից։ Մեկնաբանական հաշվետվությունը հասանելի է ձեր վահանակում։',
    },
  },
  counseling_scheduled: {
    fa: {
      title: 'جلسه مشاوره زمان‌بندی شد',
      body: 'جلسه مشاوره شما برای {date} زمان‌بندی شد. جزئیات در پنل شما موجود است.',
    },
    en: {
      title: 'Counseling session scheduled',
      body: 'Your counseling session was scheduled for {date}. Details are in your portal.',
    },
    hy: {
      title: 'Խորհրդատվական հանդիպումը պլանավորված է',
      body: 'Ձեր խորհրդատվական հանդիպումը պլանավորված է {date}-ին։ Մանրամասները ձեր վահանակում են։',
    },
  },
  counseling_completed: {
    fa: {
      title: 'جلسه مشاوره تکمیل شد',
      body: 'خلاصه جلسه مشاوره شما ثبت شد و در پنل قابل مشاهده است.',
    },
    en: {
      title: 'Counseling session completed',
      body: 'Your counseling session summary was recorded and is visible in your portal.',
    },
    hy: {
      title: 'Խորհրդատվական հանդիպումն ավարտվեց',
      body: 'Ձեր խորհրդատվական հանդիպման ամփոփումը գրանցվել է և տեսանելի է ձեր վահանակում։',
    },
  },
};

/** Render in the recipient's locale; {status} is localized from the raw enum. */
export function renderTemplate(
  template: NotificationTemplate,
  locale: Locale,
  vars: Record<string, string>,
): Rendered {
  const t = TEMPLATES[template][locale];
  const fill = (s: string) =>
    s.replace(/\{(\w+)\}/g, (_, key: string) => {
      if (key === 'status') {
        const status = vars.status as ApplicationStatus | undefined;
        return status ? STATUS_LABELS[locale][status] : '';
      }
      return vars[key] ?? '';
    });
  return { title: fill(t.title), body: fill(t.body) };
}