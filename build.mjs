// Builds dist/: an IIFE for <script> tags, an ES module, and the stylesheet.
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const banner = `/*! Doruva Consent ${pkg.version} | GPL-2.0-or-later | https://github.com/doruva/doruva-consent */`;
mkdirSync('dist', { recursive: true });

const common = { bundle: true, target: ['es2018'], legalComments: 'none', banner: { js: banner, css: banner }, define: { __VERSION__: JSON.stringify(pkg.version) } };
await esbuild.build({ ...common, entryPoints: ['src/browser.js'], outfile: 'dist/doruva-consent.min.js', format: 'iife', minify: true });
await esbuild.build({ ...common, entryPoints: ['src/browser.js'], outfile: 'dist/doruva-consent.js', format: 'iife', minify: false });
await esbuild.build({ ...common, entryPoints: ['src/index.js'], outfile: 'dist/doruva-consent.esm.js', format: 'esm', minify: false });
await esbuild.build({ ...common, entryPoints: ['src/styles.css'], outfile: 'dist/doruva-consent.min.css', minify: true });
await esbuild.build({ ...common, entryPoints: ['src/styles.css'], outfile: 'dist/doruva-consent.css', minify: false });

// Copy the build into the WordPress plugin when it sits next to this folder.
const wp = '../site/wp-content/plugins/doruva-consent/assets';
if (existsSync(wp)) {
  for (const f of ['doruva-consent.min.js', 'doruva-consent.min.css', 'doruva-consent.js', 'doruva-consent.css']) copyFileSync('dist/' + f, wp + '/' + f);
}
const size = (f) => (readFileSync('dist/' + f).length / 1024).toFixed(1) + ' KB';
console.log('built', pkg.version, 'js', size('doruva-consent.min.js'), 'css', size('doruva-consent.min.css'));
