import esbuild from 'rollup-plugin-esbuild';
import terser from '@rollup/plugin-terser';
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

const globals = {
	react: 'React',
	'react-dom': 'ReactDOM',
	'react/jsx-runtime': 'ReactJSXRuntime',
	leaflet: 'L',
	'react-leaflet': 'ReactLeaflet',
	'leaflet.vectorgrid': 'L',
};

const banner = `/*! ${pkg.name} v${pkg.version} | ${pkg.license} */`;

// The UMD build bundles leaflet.vectorgrid (as the previous webpack build did)
// so the standalone/browser bundle works with only React, ReactDOM, Leaflet,
// and ReactLeaflet globals. ESM/CJS keep it external (it is a runtime dependency).
function bundleVectorGridPlugin() {
	return {
		name: 'bundle-leaflet-vectorgrid',
		resolveId(id) {
			if (id === 'leaflet.vectorgrid') {
				return { id: '\0leaflet.vectorgrid', moduleSideEffects: true };
			}
			return null;
		},
		load(id) {
			if (id === '\0leaflet.vectorgrid') {
				return readFileSync(
					new URL('./node_modules/leaflet.vectorgrid/dist/Leaflet.VectorGrid.bundled.min.js', import.meta.url),
					'utf8',
				);
			}
			return null;
		},
	};
}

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

export default [
	{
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
	},
	{
		input,
		external: external.filter((id) => id !== 'leaflet.vectorgrid'),
		plugins: [bundleVectorGridPlugin(), esbuildPlugin],
		output: [
			{
				file: 'dist/react-leaflet-vectorgrid.js',
				format: 'umd',
				name: 'ReactLeafletVectorGrid',
				globals,
				sourcemap: true,
				banner,
				exports: 'default',
			},
			{
				file: 'dist/react-leaflet-vectorgrid.min.js',
				format: 'umd',
				name: 'ReactLeafletVectorGrid',
				globals,
				sourcemap: true,
				banner,
				exports: 'default',
				plugins: [terser()],
			},
		],
	},
];
