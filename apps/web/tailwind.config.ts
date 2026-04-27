import config from '../../packages/config/tailwind/tailwind.config';

export default {
  ...config,
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
};
