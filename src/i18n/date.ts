import { ui, type Lang } from './ui';

const locales: Record<Lang, string> = {
  en: 'en-GB',
  de: 'de-DE',
  fa: 'fa-IR-u-ca-gregory',
};

function formatMonth(value: string, lang: Lang): string {
  const [year, month] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locales[lang], {
    year: 'numeric',
    month: month ? 'short' : undefined,
    timeZone: 'UTC',
  }).format(Date.UTC(year, (month ?? 1) - 1));
}

export function formatRange(start: string, end: string | null, lang: Lang): string {
  return `${formatMonth(start, lang)} – ${end ? formatMonth(end, lang) : ui[lang]['date.present']}`;
}