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
  'switcher.label': 'Language',
  'theme.toggle': 'Switch between light and dark mode',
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
  'switcher.label': 'Sprache',
  'theme.toggle': 'Zwischen hellem und dunklem Modus wechseln',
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
  'switcher.label': 'زبان',
  'theme.toggle': 'تغییر حالت روشن و تیره',
};

export const ui: Record<Lang, Strings> = { en, de, fa };

// '/de/projects/' -> 'projects/', '/projects/' -> 'projects/'
export function pathWithoutLang(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  if (langCodes.includes(parts[0] as Lang)) parts.shift();
  return parts.length ? parts.join('/') + '/' : '';
}