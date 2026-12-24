export const languages = {
  en: { label: 'English', dir: 'ltr' },
  de: { label: 'Deutsch', dir: 'ltr' },
  fa: { label: 'فارسی', dir: 'rtl' },
} as const;

export type Lang = keyof typeof languages;

export const defaultLang: Lang = 'en';
export const langCodes = Object.keys(languages) as Lang[];

const en = {
  'nav.label': 'Main menu',
  'nav.projects': 'Projects',
  'nav.skills': 'Skills',
  'skills.learning': 'learning',
  'skills.languages': 'Languages',
  'nav.education': 'Education',
  'date.present': 'present',
  'nav.contact': 'Contact',
  'contact.email': 'Email',
  'contact.copy': 'Copy',
  'contact.copied': 'Copied',
  'contact.name': 'Your name',
  'contact.message': 'Your message',
  'contact.send': 'Open in email app',
  'contact.subject': 'Website contact',
  'contact.hint': 'The button opens your email app with the message filled in. This website stores nothing.',
  'switcher.label': 'Language',
  'theme.toggle': 'Switch between light and dark mode',
  'season.winter': 'Turn snow on or off',
  'season.spring': 'Turn spring flowers on or off',
  'season.summer': 'Turn summer animation on or off',
  'season.autumn': 'Turn falling leaves on or off',
};

type Strings = Record<keyof typeof en, string>;

const de: Strings = {
  'nav.label': 'Hauptmenü',
  'nav.projects': 'Projekte',
  'nav.skills': 'Kenntnisse',
  'skills.learning': 'lerne ich gerade',
  'skills.languages': 'Sprachen',
  'nav.education': 'Bildung',
  'date.present': 'heute',
  'nav.contact': 'Kontakt',
  'contact.email': 'E-Mail',
  'contact.copy': 'Kopieren',
  'contact.copied': 'Kopiert',
  'contact.name': 'Ihr Name',
  'contact.message': 'Ihre Nachricht',
  'contact.send': 'Im E-Mail-Programm öffnen',
  'contact.subject': 'Kontakt über die Website',
  'contact.hint': 'Die Schaltfläche öffnet Ihr E-Mail-Programm mit der fertigen Nachricht. Diese Website speichert nichts.',
  'switcher.label': 'Sprache',
  'theme.toggle': 'Zwischen hellem und dunklem Modus wechseln',
  'season.winter': 'Schnee ein- oder ausschalten',
  'season.spring': 'Frühlingsblumen ein- oder ausschalten',
  'season.summer': 'Sommeranimation ein- oder ausschalten',
  'season.autumn': 'Fallende Blätter ein- oder ausschalten',
};

const fa: Strings = {
  'nav.label': 'منوی اصلی',
  'nav.projects': 'پروژه‌ها',
  'nav.skills': 'مهارت‌ها',
  'skills.learning': 'در حال یادگیری',
  'skills.languages': 'زبان‌ها',
  'nav.education': 'تحصیلات',
  'date.present': 'اکنون',
  'nav.contact': 'تماس',
  'contact.email': 'ایمیل',
  'contact.copy': 'کپی',
  'contact.copied': 'کپی شد',
  'contact.name': 'نام شما',
  'contact.message': 'پیام شما',
  'contact.send': 'باز کردن در برنامه‌ی ایمیل',
  'contact.subject': 'تماس از طریق وب‌سایت',
  'contact.hint': 'این دکمه برنامه‌ی ایمیل شما را با متن آماده باز می‌کند. این وب‌سایت چیزی ذخیره نمی‌کند.',
  'switcher.label': 'زبان',
  'theme.toggle': 'تغییر حالت روشن و تیره',
  'season.winter': 'روشن یا خاموش کردن برف',
  'season.spring': 'روشن یا خاموش کردن گل‌های بهاری',
  'season.summer': 'روشن یا خاموش کردن انیمیشن تابستان',
  'season.autumn': 'روشن یا خاموش کردن برگ‌ریزان',
};

export const ui: Record<Lang, Strings> = { en, de, fa };

// '/de/projects/' -> 'projects/', '/projects/' -> 'projects/'
export function pathWithoutLang(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  if (langCodes.includes(parts[0] as Lang)) parts.shift();
  return parts.length ? parts.join('/') + '/' : '';
}