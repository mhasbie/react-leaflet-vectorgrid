import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

await build({
	entryPoints: [path.join(root, 'tests/e2e/fixture.jsx')],
	bundle: true,
	outfile: path.join(root, '.e2e-build/fixture.js'),
	format: 'iife',
	platform: 'browser',
	target: 'es2018',
	jsx: 'automatic',
	loader: { '.js': 'jsx', '.jsx': 'jsx' },
	sourcemap: false,
	define: {
		'process.env.NODE_ENV': '"development"',
	},
	logLevel: 'info',
});

console.log('E2E fixture built to .e2e-build/fixture.js');
