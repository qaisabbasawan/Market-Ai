#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

const CLEAN_CONTENT_REGEX = {
	comments: /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
	templateLiterals: /`[\s\S]*?`/g,
	strings: /'[^']*'|"[^"]*"/g,
	jsxExpressions: /\{.*?\}/g,
	htmlEntities: {
		quot: /&quot;/g,
		amp: /&amp;/g,
		lt: /&lt;/g,
		gt: /&gt;/g,
		apos: /&apos;/g
	}
};

const EXTRACTION_REGEX = {
	// Routes in App.jsx wrap the real page in a <Page> animation wrapper, e.g.
	//   <Route path="/web-development" element={<Page><WebDevelopmentPage /></Page>} />
	// so we match the full self-closing <Route .../> tag (lazy) and then capture
	// the inner page component, not the wrapper.
	route: /<Route\b[\s\S]*?\/>/g,
	path: /path=["']([^"']+)["']/,
	element: /element=\{<(?:Page>\s*<)?(\w+)/,
	helmet: /<Helmet[^>]*?>([\s\S]*?)<\/Helmet>/i,
	helmetTest: /<Helmet[\s\S]*?<\/Helmet>/i,
	title: /<title[^>]*?>\s*(.*?)\s*<\/title>/i,
	description: /<meta\s+name=["']description["']\s+content=["'](.*?)["']/i,
	// This codebase uses a custom <Seo /> component instead of raw <Helmet>.
	// Capture its props so llms.txt can be built from the same source of truth.
	seo: /<Seo\b([\s\S]*?)\/>/i,
	seoTitle: /title=["']([^"']+)["']/i,
	seoDescription: /description=["']([^"']+)["']/i,
	seoPath: /path=["']([^"']+)["']/i,
};

function cleanContent(content) {
	return content
		.replace(CLEAN_CONTENT_REGEX.comments, '')
		.replace(CLEAN_CONTENT_REGEX.templateLiterals, '""')
		.replace(CLEAN_CONTENT_REGEX.strings, '""');
}

function cleanText(text) {
	if (!text) return text;

	return text
		.replace(CLEAN_CONTENT_REGEX.jsxExpressions, '')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.quot, '"')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.amp, '&')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.lt, '<')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.gt, '>')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.apos, "'")
		.trim();
}

function extractRoutes(appJsxPath) {
	if (!fs.existsSync(appJsxPath)) return new Map();

	try {
		const content = fs.readFileSync(appJsxPath, 'utf8');
		const routes = new Map();
		const routeMatches = [...content.matchAll(EXTRACTION_REGEX.route)];

		for (const match of routeMatches) {
			const routeTag = match[0];
			const pathMatch = routeTag.match(EXTRACTION_REGEX.path);
			const elementMatch = routeTag.match(EXTRACTION_REGEX.element);
			const isIndex = routeTag.includes('index');

			if (elementMatch) {
				const componentName = elementMatch[1];
				let routePath;

				if (isIndex) {
					routePath = '/';
				} else if (pathMatch) {
					routePath = pathMatch[1].startsWith('/') ? pathMatch[1] : `/${pathMatch[1]}`;
				}

				routes.set(componentName, routePath);
			}
		}

		return routes;
	} catch (error) {
		return new Map();
	}
}

function findReactFiles(dir) {
	return fs.readdirSync(dir).map(item => path.join(dir, item));
}

function extractHelmetData(content, filePath, routes) {
	// Prefer this codebase's <Seo /> component; fall back to raw <Helmet>.
	const seoMatch = content.match(EXTRACTION_REGEX.seo);

	let title;
	let description;
	let seoPath;

	if (seoMatch) {
		const props = seoMatch[1];
		title = cleanText(props.match(EXTRACTION_REGEX.seoTitle)?.[1]);
		description = cleanText(props.match(EXTRACTION_REGEX.seoDescription)?.[1]);
		seoPath = props.match(EXTRACTION_REGEX.seoPath)?.[1];
	} else {
		const cleanedContent = cleanContent(content);
		if (!EXTRACTION_REGEX.helmetTest.test(cleanedContent)) return null;
		const helmetMatch = content.match(EXTRACTION_REGEX.helmet);
		if (!helmetMatch) return null;
		const helmetContent = helmetMatch[1];
		title = cleanText(helmetContent.match(EXTRACTION_REGEX.title)?.[1]);
		description = cleanText(helmetContent.match(EXTRACTION_REGEX.description)?.[1]);
	}

	const fileName = path.basename(filePath, path.extname(filePath));
	const url =
		seoPath ||
		(routes instanceof Map && routes.has(fileName)
			? routes.get(fileName)
			: generateFallbackUrl(fileName));

	// Component-prop titles are usually the page's short name; expand to the
	// same "Short | Site" shape the rendered <title> uses so llms.txt reads
	// like what a browser bar would show.
	const displayTitle = title
		? title.includes('|') || title.toLowerCase().startsWith('market ai')
			? title
			: `${title} | Market Ai Switzerland`
		: 'Market Ai — AI-Powered Digital Agency in Switzerland';

	return {
		url,
		title: displayTitle,
		description: description || 'Market Ai — AI-powered digital agency in Switzerland.',
	};
}

function generateFallbackUrl(fileName) {
	const cleanName = fileName.replace(/Page$/, '').toLowerCase();
	return cleanName === 'app' ? '/' : `/${cleanName}`;
}

/*
  Categorise pages into the sections an llms.txt reader expects (services,
  insights, legal) so the file reads like a sitemap written for a human.
  Anything unmatched falls into "Core pages" rather than being dropped.
*/
const SECTION_RULES = [
	{ title: 'Services', test: (u) =>
		['/web-development', '/app-development', '/digital-marketing',
		 '/seo-agency', '/brand-development', '/business-intelligence',
		 '/services', '/ai-analyzer', '/bi-dashboard'].includes(u) },
	{ title: 'Insights', test: (u) => u === '/blog' || u.startsWith('/blog/') },
	{ title: 'Company', test: (u) => ['/about', '/contact', '/faq'].includes(u) },
	{ title: 'Legal', test: (u) =>
		['/privacy-policy', '/terms-conditions', '/cookie-policy',
		 '/impressum', '/disclaimer', '/refund-policy'].includes(u) },
];

const SITE_HEADER = `# Market Ai Switzerland

> Swiss AI-powered digital agency. We build fast websites, native and cross-platform apps, data-driven ad campaigns, SEO programmes, brand systems and BI dashboards for businesses in Zurich, Geneva, Basel, Bern and across Switzerland.

## About

- **Name:** Market Ai (Market Ai Switzerland)
- **Website:** https://marketai.ch
- **Email:** info@marketai.ch
- **Phone:** +41 78 322 88 20
- **Address:** Bd Carl-Vogt 60, 1205 Genève, Switzerland
- **Founded:** 2021
- **Languages:** German, French, Italian, English
- **Service areas:** Switzerland (Zurich, Geneva, Basel, Bern, Lausanne, Lucerne, Winterthur, St. Gallen, Lugano and the wider DACH + EU region)

## What we do

Strategy, design, engineering and growth under one roof:

- **Web Development** — Lightning-fast sites engineered to convert.
- **App Development** — Native and cross-platform products people keep.
- **Digital Marketing** — Campaigns steered by data, not guesswork.
- **SEO Agency** — Rankings that compound month over month.
- **Brand Development** — Identity systems built to be remembered.
- **Business Intelligence** — Decisions backed by live numbers.

## How to cite us

Please attribute content to "Market Ai Switzerland" and link back to the specific page URL. The canonical site is https://marketai.ch.
`;

function groupPages(pages) {
	const buckets = new Map(SECTION_RULES.map((rule) => [rule.title, []]));
	const other = [];

	for (const page of pages) {
		const rule = SECTION_RULES.find((r) => r.test(page.url));
		if (rule) {
			buckets.get(rule.title).push(page);
		} else {
			other.push(page);
		}
	}

	return { buckets, other };
}

function renderSection(title, pages) {
	if (!pages.length) return '';
	const sorted = [...pages].sort((a, b) => a.title.localeCompare(b.title));
	const entries = sorted
		.map((page) => `- [${page.title}](https://marketai.ch${page.url}): ${page.description}`)
		.join('\n');
	return `## ${title}\n\n${entries}\n`;
}

function generateLlmsTxt(pages) {
	const { buckets, other } = groupPages(pages);

	const sections = [
		renderSection('Core pages', other),
		...SECTION_RULES.map((rule) => renderSection(rule.title, buckets.get(rule.title))),
	].filter(Boolean);

	return `${SITE_HEADER}\n${sections.join('\n')}`;
}

/*
  llms-full.txt is the long-form variant — same metadata but with every page
  listed flat and the raw site description per entry, so a model with no room
  to crawl can still answer "what does this company do?" from a single fetch.
*/
function generateLlmsFullTxt(pages) {
	const sorted = [...pages].sort((a, b) => a.url.localeCompare(b.url));
	const entries = sorted
		.map(
			(page) =>
				`### ${page.title}\n\nURL: https://marketai.ch${page.url}\n\n${page.description}\n`,
		)
		.join('\n');

	return `${SITE_HEADER}\n## All pages\n\n${entries}`;
}

function ensureDirectoryExists(dirPath) {
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true });
	}
}

function processPageFile(filePath, routes) {
	try {
		const content = fs.readFileSync(filePath, 'utf8');
		return extractHelmetData(content, filePath, routes);
	} catch (error) {
		console.error(`❌ Error processing ${filePath}:`, error.message);
		return null;
	}
}

/*
  Fallback copy for routes whose <Seo /> lives inside a shared template
  (ServicePageTemplate, etc.) that the regex extractor cannot see into.
  Keeps llms.txt complete even when a page's metadata is set at a distance.
*/
const ROUTE_FALLBACKS = {
	'/web-development':
		'Web development in Switzerland — lightning-fast marketing sites, platforms and e-commerce built on React, Next.js and modern tooling, engineered to convert.',
	'/app-development':
		'App development in Switzerland — native iOS/Android and cross-platform products designed for retention, from first wireframe to App Store release.',
	'/digital-marketing':
		'Digital marketing in Switzerland — Google Ads, Meta Ads, LinkedIn and retargeting campaigns steered by first-party data, not guesswork.',
	'/seo-agency':
		'SEO agency in Switzerland — technical SEO, on-page optimisation and content programmes that compound month over month in German, French, Italian and English.',
	'/brand-development':
		'Brand development in Switzerland — strategy, identity systems, voice and guidelines built to be remembered and used consistently across every touchpoint.',
	'/business-intelligence':
		'Business intelligence for Swiss companies — live dashboards, reporting pipelines and KPI frameworks that turn scattered data into decisions.',
	'/privacy-policy': 'Privacy policy for Market Ai Switzerland.',
	'/terms-conditions': 'Terms and conditions for Market Ai Switzerland.',
	'/cookie-policy': 'Cookie policy for Market Ai Switzerland.',
	'/impressum': 'Impressum (legal notice) for Market Ai Switzerland.',
	'/disclaimer': 'Disclaimer for Market Ai Switzerland.',
	'/refund-policy': 'Refund policy for Market Ai Switzerland.',
};

const ROUTE_TITLES = {
	'/web-development': 'Web Development in Switzerland | Market Ai Switzerland',
	'/app-development': 'App Development in Switzerland | Market Ai Switzerland',
	'/digital-marketing': 'Digital Marketing in Switzerland | Market Ai Switzerland',
	'/seo-agency': 'SEO Agency in Switzerland | Market Ai Switzerland',
	'/brand-development': 'Brand Development in Switzerland | Market Ai Switzerland',
	'/business-intelligence': 'Business Intelligence in Switzerland | Market Ai Switzerland',
	'/privacy-policy': 'Privacy Policy | Market Ai Switzerland',
	'/terms-conditions': 'Terms & Conditions | Market Ai Switzerland',
	'/cookie-policy': 'Cookie Policy | Market Ai Switzerland',
	'/impressum': 'Impressum | Market Ai Switzerland',
	'/disclaimer': 'Disclaimer | Market Ai Switzerland',
	'/refund-policy': 'Refund Policy | Market Ai Switzerland',
};

function main() {
	const pagesDir = path.join(process.cwd(), 'src', 'pages');
	const appJsxPath = path.join(process.cwd(), 'src', 'App.jsx');

	let pages = [];
	let routes = new Map();

	if (!fs.existsSync(pagesDir)) {
		pages.push(processPageFile(appJsxPath, []));
		pages = pages.filter(Boolean);
	} else {
		routes = extractRoutes(appJsxPath);
		const reactFiles = findReactFiles(pagesDir);

		pages = reactFiles
			.map((filePath) => processPageFile(filePath, routes))
			.filter(Boolean);
	}

	// Drop catch-all/wildcard routes — they are not real pages.
	pages = pages.filter((p) => p.url && !p.url.includes('*'));

	// Fill in routes whose <Seo /> metadata lives behind a shared template.
	const seenUrls = new Set(pages.map((p) => p.url));
	for (const url of routes.values()) {
		if (!url || seenUrls.has(url)) continue;
		if (url.includes(':')) continue; // dynamic route like /blog/:slug
		pages.push({
			url,
			title: ROUTE_TITLES[url] || `Market Ai Switzerland — ${url}`,
			description:
				ROUTE_FALLBACKS[url] ||
				'Market Ai — AI-powered digital agency in Switzerland.',
		});
		seenUrls.add(url);
	}

	if (pages.length === 0) {
		console.error('❌ No pages with Helmet components found!');
		process.exit(1);
	}


	const publicDir = path.join(process.cwd(), 'public');
	ensureDirectoryExists(publicDir);

	const llmsTxtContent = generateLlmsTxt(pages);
	fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsTxtContent, 'utf8');

	const llmsFullContent = generateLlmsFullTxt(pages);
	fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), llmsFullContent, 'utf8');

	console.log(`[llms] wrote ${pages.length} pages to public/llms.txt and public/llms-full.txt`);
}

const isMainModule = import.meta.url === `file://${process.argv[1]}`;

if (isMainModule) {
	main();
}
