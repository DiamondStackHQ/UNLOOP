import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],

  manifest: {
    name: 'Unloop',
    description:
      'Break the scrolling habit. Reclaim your focus and take control of your time.',
    version: '0.1.0',

    permissions: [
      'storage',
      'declarativeNetRequest',
      'alarms',
    ],
  },
});