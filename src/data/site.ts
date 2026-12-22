import type { Lang } from '../i18n/ui';

const name: Record<Lang, string> = {
  en: 'Nima Saadati',
  de: 'Nima Saadati',
  fa: 'نیما سعادتی',
};

const title: Record<Lang, string> = {
  en: 'Applied Computer Science student',
  de: 'Student der Angewandten Informatik',
  fa: 'دانشجوی انفورماتیک کاربردی',
};

export const site = { name, title, photo: '/avatar.webp' };