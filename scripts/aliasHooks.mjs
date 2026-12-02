/**
 * scripts/aliasHooks.mjs
 * -----------------------
 * Resolves the app's `@/…` import alias (tsconfig paths) for check scripts,
 * so they can import modules that use it, e.g. lib/accountPage.ts.
 *
 * Use: node --experimental-strip-types --import ./scripts/aliasHooks.mjs <script>
 */

import { existsSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CANDIDATES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith('@/')) return nextResolve(specifier, context);
    const base = ROOT + specifier.slice(2);
    const file = CANDIDATES.map(ext => base + ext).find(p => existsSync(p) && statSync(p).isFile());
    if (!file) throw new Error(`aliasHooks: cannot resolve ${specifier}`);
    return nextResolve(pathToFileURL(file).href, context);
  },
});
