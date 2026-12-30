import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      'no-restricted-imports': ['error', {
        paths: [
          { name: 'sonner', importNames: ['toast'], message: "Use `toast` from '@/lib/toast' (auto-closes after 3/5 s)." },
          { name: 'react-hot-toast', message: "Use `toast` from '@/lib/toast'." },
        ],
      }],
    },
  },
  { files: ['lib/toast.ts'], rules: { 'no-restricted-imports': 'off' } },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);
