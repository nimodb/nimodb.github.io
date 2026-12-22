// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://nimodb.github.io',

  i18n: {
      defaultLocale: 'en',
      locales: ['en', 'de', 'fa'],
  },

  vite: {
    plugins: [tailwindcss()]
  }
});