import { build } from 'esbuild';
import { copyFile, mkdir, readdir, unlink } from 'node:fs/promises';

await mkdir('assets/three', { recursive: true });
for (const file of await readdir('assets/three')) {
  if (/^shared-[A-Z0-9]+\.js$/.test(file)) await unlink(`assets/three/${file}`);
}
await build({
  entryPoints: { 'scene.bundle': 'src/three/scene-controller.js', 'splash.bundle': 'src/three/splash-scene.js', 'nav-logo.bundle': 'src/three/nav-logo.js', 'electric-logo.bundle': 'src/three/electric-logo-entry.jsx' },
  outdir: 'assets/three',
  splitting: true,
  chunkNames: 'shared-[hash]',
  bundle: true,
  format: 'esm',
  target: ['es2020'],
  minify: true,
  legalComments: 'inline'
});
await copyFile('src/three/bootstrap.js', 'assets/three/bootstrap.js');
await copyFile('src/three/splash-bootstrap.js', 'assets/three/splash-bootstrap.js');
await copyFile('src/three/nav-logo-bootstrap.js', 'assets/three/nav-logo-bootstrap.js');
await copyFile('node_modules/three/LICENSE', 'assets/three/THREE-LICENSE.txt');

await copyFile('components/electric-logo/REACT-BITS-LICENSE.txt', 'assets/three/REACT-BITS-LICENSE.txt');
