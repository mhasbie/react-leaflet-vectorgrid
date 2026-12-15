import esbuild from 'rollup-plugin-esbuild';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

const input = 'src/index.js';
const external = [
	'react',
	'react-dom',
	'react/jsx-runtime',
	'leaflet',
	'react-leaflet',
	'leaflet.vectorgrid',
];

const banner = `/*! ${pkg.name} v${pkg.version} | ${pkg.license} */`;

const esbuildPlugin = esbuild({
	include: /\.[jt]sx?$/,
	exclude: /node_modules/,
	sourceMap: true,
	minify: false,
	jsx: 'transform',
	jsxFactory: 'React.createElement',
	jsxFragment: 'React.Fragment',
	target: 'es2018',
});

export default {
	input,
	external,
	plugins: [esbuildPlugin],
	output: [
		{
			file: 'dist/index.js',
			format: 'es',
			sourcemap: true,
			banner,
		},
		{
			file: 'dist/index.cjs',
			format: 'cjs',
			sourcemap: true,
			banner,
			exports: 'default',
		},
	],
};
