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

// Leave a value empty ('') to hide it on the site
const contact = {
  email: 'nsaadati277@gmail.com',
  github: 'nimodb',
  linkedin: 'nimasaadati',
};

export const site = { name, title, photo: '/avatar.webp', contact };