// Writes public/_headers from the same list the middleware uses, so both stay in step.
import { readFile, writeFile } from 'node:fs/promises';

const src = await readFile(new URL('../src/lib/security-headers.ts', import.meta.url), 'utf8');
const lines = [...src.matchAll(/^\s*'([^']+)':\s*(['"])(.*)\2,\s*$/gm)].map(([, k, , v]) => `  ${k}: ${v}`);
if (lines.length < 6) throw new Error('write-headers: could not read src/lib/security-headers.ts');
await writeFile(new URL('../public/_headers', import.meta.url), `/*\n${lines.join('\n')}\n`);
console.log(`write-headers: ${lines.length} security headers written to public/_headers`);
