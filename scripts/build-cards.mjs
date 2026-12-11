import { build } from 'esbuild';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import postcss from 'postcss';
const exec = promisify(execFile);
await mkdir('assets/cards', { recursive: true });
await exec('node_modules/.bin/tailwindcss', ['-i', 'src/cards/cards.css', '-o', 'assets/cards/cards.css', '--minify']);
const css = postcss.parse(await readFile('assets/cards/cards.css', 'utf8'));
css.walkAtRules('layer', rule => { if (rule.nodes) rule.replaceWith(...rule.nodes); else rule.remove(); });
css.walkRules(rule => {
  if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
  rule.selectors = rule.selectors.map(selector => {
    if (selector === ':root' || selector === ':host') return ':is(#cometCardRoot,#focusCardsRoot)';
    return ':is(#cometCardRoot,#focusCardsRoot) ' + selector;
  });
});
await writeFile('assets/cards/cards.css', css.toString());
for (const [name, file] of Object.entries({ react:'LICENSE', 'react-dom':'LICENSE', scheduler:'LICENSE', clsx:'license', 'tailwind-merge':'LICENSE.md', tailwindcss:'LICENSE', motion:'LICENSE.md', 'motion-dom':'LICENSE.md', 'motion-utils':'LICENSE.md', 'framer-motion':'LICENSE.md' })) {
  await copyFile(`node_modules/${name}/${file}`, `assets/cards/${name}-LICENSE.txt`);
}
await build({ entryPoints:['src/cards/entry.tsx'], outfile:'assets/cards/cards.js', bundle:true, format:'esm', target:['es2020'], minify:true, define:{'process.env.NODE_ENV':'"production"'}, legalComments:'inline' });
