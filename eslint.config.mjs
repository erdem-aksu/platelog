import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Images are served as they are (`images.unoptimized`), so next/image gives no benefit here.
      '@next/next/no-img-element': 'off',
      // Flags the common fetch-on-mount pattern; a warning so it stays visible without blocking CI.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'node_modules/**', 'data/**', 'public/**', 'test-results/**', 'next-env.d.ts']),
]);
