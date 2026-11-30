// Builds dist/partner-sdk.min.js (IIFE, global `LounnPartner`),
// dist/partner-sdk.esm.js and dist/types/*.d.ts.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const MAX_MIN_BYTES = 8 * 1024;
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const banner = `/*! lounn-partner-sdk v${pkg.version} | MIT License | https://github.com/LounnMX/lounn-partner-sdk */`;

const common = {
  bundle: true,
  target: 'es2017',
  platform: 'browser',
  legalComments: 'none',
  banner: { js: banner },
  define: { __SDK_VERSION__: JSON.stringify(pkg.version) },
  logLevel: 'warning',
};

rmSync('dist', { recursive: true, force: true });

await build({
  ...common,
  entryPoints: ['src/iife.ts'],
  outfile: 'dist/partner-sdk.min.js',
  format: 'iife',
  globalName: 'LounnPartner',
  minify: true,
});

await build({
  ...common,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/partner-sdk.esm.js',
  format: 'esm',
});

execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.build.json'], { stdio: 'inherit' });

let tooBig = false;
for (const file of ['dist/partner-sdk.min.js', 'dist/partner-sdk.esm.js']) {
  const buf = readFileSync(file);
  const sri = 'sha384-' + createHash('sha384').update(buf).digest('base64');
  console.log(`${file}  ${buf.length} B  (${gzipSync(buf).length} B gzip)  ${sri}`);
  if (file.endsWith('.min.js') && buf.length > MAX_MIN_BYTES) tooBig = true;
}
if (tooBig) {
  console.error(`dist/partner-sdk.min.js exceeds the ${MAX_MIN_BYTES} B budget`);
  process.exit(1);
}
