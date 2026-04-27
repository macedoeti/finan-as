import nextPlugin from '@next/eslint-plugin-next/dist/index.js';
import base from './base.mjs';

export default [
  ...base,
  {
    plugins: {
      '@next/next': nextPlugin,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
    },
  },
];
