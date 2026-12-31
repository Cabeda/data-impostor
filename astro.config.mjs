import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { napiImageService } from '@astrojs/image-napi';

import sitemap from '@astrojs/sitemap';

import remarkToc from 'remark-toc';

// https://astro.build/config
export default defineConfig({
	site: 'https://cabeda.dev',
	prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
	build: {
		// Inline every stylesheet: a 2 KB component stylesheet in a separate
		// request is a render-blocking round trip on every page.
		inlineStylesheets: 'always',
	},
	session: false,
	experimental: {
		incrementalBuild: true,
		collectionStorageDrivers: true,
		collectionMetadata: true,
	},
	integrations: [mdx(
		{
			syntaxHighlight: 'shiki',
			shikiConfig: {
				theme: 'github-dark-default', themes: {
					light: 'github-light',
					dark: 'github-dark',
				},
			},
			remarkPlugins: [[remarkToc, { heading: "contents" }]],
			remarkRehype: { footnoteLabel: 'Footnotes' },
		}
	), sitemap()],
	vite: {
		// The image service is bundled into the server output; keep its native
		// Rust binding external so Vite does not try to parse the .node binary.
		resolve: { external: ['@napi-rs/image'] },
	},
	image: {
		service: napiImageService(),
		responsiveStyles: false,
		remotePatterns: [
			{
				protocol: "https",
				hostname: "**.amazonaws.com",
			},
		],
	},
});
