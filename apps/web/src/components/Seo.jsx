import React from 'react';
import { Helmet } from 'react-helmet';
import { SITE } from '@/data/site.js';

const absolute = (path = '/') => {
  if (!path) return SITE.url;
  if (path.startsWith('http')) return path;
  return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`;
};

/**
 * Geographic coordinates for the Geneva office. Fed into geo.position / ICBM
 * meta tags and into the LocalBusiness schema so local-pack and map-based
 * answer engines can place us on the map without geocoding the postal address.
 */
const GEO_COORDINATES = {
  latitude: 46.2008,
  longitude: 6.1356,
};

/**
 * Seo — one component that owns every head tag for a page.
 *
 * Handles title, description, canonical, robots, Open Graph, Twitter cards and
 * any number of JSON-LD blocks. Pages pass content; nothing here is duplicated
 * across the codebase.
 */
const Seo = ({
  title,
  description = SITE.description,
  path = '/',
  image,
  type = 'website',
  keywords,
  noindex = false,
  publishedTime,
  modifiedTime,
  author,
  schema,
  children,
}) => {
  const fullTitle = title ? `${title} | ${SITE.name} Switzerland` : `${SITE.name} — ${SITE.tagline}`;
  const canonical = absolute(path);
  const ogImage = image ? absolute(image) : `${SITE.url}/og-default.png`;
  const schemas = Array.isArray(schema) ? schema.filter(Boolean) : schema ? [schema] : [];

  return (
    <Helmet prioritizeSeoTags>
      <html lang="en" />
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <link rel="canonical" href={canonical} />
      {/*
        Hreflang alternates. The site is English-only today, so every locale
        maps to the same URL and x-default points at the canonical English
        page — the shape Google wants even for single-language sites so it
        does not guess.
      */}
      <link rel="alternate" hrefLang="en" href={canonical} />
      <link rel="alternate" hrefLang="en-CH" href={canonical} />
      <link rel="alternate" hrefLang="x-default" href={canonical} />
      <meta
        name="robots"
        content={
          noindex
            ? 'noindex, nofollow'
            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        }
      />
      {/*
        Explicitly allow the big AI-answer crawlers at page level too. The
        robots.txt is the source of truth, but a per-page signal keeps answer
        engines from misreading a stray meta from a third-party embed.
      */}
      <meta name="GPTBot" content="index, follow" />
      <meta name="ClaudeBot" content="index, follow" />
      <meta name="PerplexityBot" content="index, follow" />
      <meta name="Google-Extended" content="index, follow" />
      <meta name="OAI-SearchBot" content="index, follow" />

      {/* Authorship / publishing signals */}
      <meta name="author" content={author || SITE.legalName} />
      <meta name="publisher" content={SITE.legalName} />
      <meta name="copyright" content={SITE.legalName} />

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE.legalName} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={title || SITE.name} />
      <meta property="og:locale" content="en_CH" />
      <meta property="og:locale:alternate" content="de_CH" />
      <meta property="og:locale:alternate" content="fr_CH" />
      <meta property="og:locale:alternate" content="it_CH" />
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}
      {author && <meta property="article:author" content={author} />}

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={title || SITE.name} />

      {/* Geo signals for local search and map-based answer engines */}
      <meta name="geo.region" content="CH-GE" />
      <meta name="geo.placename" content={SITE.address.city} />
      <meta
        name="geo.position"
        content={`${GEO_COORDINATES.latitude};${GEO_COORDINATES.longitude}`}
      />
      <meta
        name="ICBM"
        content={`${GEO_COORDINATES.latitude}, ${GEO_COORDINATES.longitude}`}
      />

      {schemas.map((entry, index) => (
        <script type="application/ld+json" key={index}>
          {JSON.stringify(entry)}
        </script>
      ))}

      {children}
    </Helmet>
  );
};

/* ------------------------------------------------------------------ *
 * Reusable structured-data builders
 * ------------------------------------------------------------------ */

export const organizationSchema = () => {
  const SERVICE_CATALOG = [
    { name: 'Web Development', url: `${SITE.url}/web-development` },
    { name: 'App Development', url: `${SITE.url}/app-development` },
    { name: 'Digital Marketing', url: `${SITE.url}/digital-marketing` },
    { name: 'SEO Agency', url: `${SITE.url}/seo-agency` },
    { name: 'Brand Development', url: `${SITE.url}/brand-development` },
    { name: 'Business Intelligence', url: `${SITE.url}/business-intelligence` },
  ];

  return {
    '@context': 'https://schema.org',
    '@type': ['ProfessionalService', 'LocalBusiness', 'Organization'],
    '@id': `${SITE.url}/#organization`,
    name: SITE.name,
    legalName: SITE.legalName,
    alternateName: ['Market AI', 'MarketAI Switzerland'],
    slogan: SITE.tagline,
    url: SITE.url,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE.url}/logo.png`,
      width: 1200,
      height: 421,
      caption: `${SITE.legalName} logo`,
    },
    image: `${SITE.url}/og-default.png`,
    description: SITE.description,
    email: SITE.email,
    telephone: SITE.phone,
    foundingDate: SITE.founded,
    priceRange: '$$$',
    currenciesAccepted: 'CHF, EUR, USD',
    paymentAccepted: 'Bank Transfer, Credit Card, Invoice',
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.address.street,
      postalCode: SITE.address.postalCode,
      addressLocality: SITE.address.city,
      addressRegion: 'GE',
      addressCountry: SITE.address.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: GEO_COORDINATES.latitude,
      longitude: GEO_COORDINATES.longitude,
    },
    hasMap: `https://www.google.com/maps?q=${GEO_COORDINATES.latitude},${GEO_COORDINATES.longitude}`,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '18:00',
      },
    ],
    areaServed: [
      { '@type': 'Country', name: 'Switzerland' },
      ...['Zurich', 'Geneva', 'Basel', 'Bern', 'Lausanne', 'Lucerne'].map((city) => ({
        '@type': 'City',
        name: city,
      })),
    ],
    serviceArea: {
      '@type': 'GeoCircle',
      geoMidpoint: {
        '@type': 'GeoCoordinates',
        latitude: 46.8182,
        longitude: 8.2275,
      },
      geoRadius: 200000,
    },
    availableLanguage: SITE.languages,
    knowsLanguage: SITE.languages,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Digital Agency Services',
      itemListElement: SERVICE_CATALOG.map((service, index) => ({
        '@type': 'Offer',
        position: index + 1,
        itemOffered: {
          '@type': 'Service',
          name: service.name,
          url: service.url,
          provider: { '@id': `${SITE.url}/#organization` },
          areaServed: { '@type': 'Country', name: 'Switzerland' },
        },
      })),
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: SITE.phone,
        email: SITE.email,
        contactType: 'customer service',
        areaServed: ['CH', 'DE', 'FR', 'IT', 'AT', 'EU'],
        availableLanguage: SITE.languages,
      },
      {
        '@type': 'ContactPoint',
        telephone: SITE.phone,
        email: SITE.email,
        contactType: 'sales',
        areaServed: ['CH', 'EU'],
        availableLanguage: SITE.languages,
      },
    ],
    sameAs: [SITE.social.linkedin, SITE.social.twitter].filter(Boolean),
  };
};

export const websiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE.url}/#website`,
  url: SITE.url,
  name: SITE.name,
  alternateName: SITE.legalName,
  description: SITE.description,
  publisher: { '@id': `${SITE.url}/#organization` },
  inLanguage: ['en-CH', 'en'],
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE.url}/blog?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
});

/**
 * WebPage with a `speakable` spec — the signal voice assistants and AEO
 * crawlers use to pick which parts of the page to read aloud. CSS selectors
 * point at the main heading and lead paragraph that every page shares.
 */
export const webPageSchema = ({ title, description, path = '/' } = {}) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': `${absolute(path)}#webpage`,
  url: absolute(path),
  name: title,
  description: description || SITE.description,
  isPartOf: { '@id': `${SITE.url}/#website` },
  inLanguage: 'en-CH',
  about: { '@id': `${SITE.url}/#organization` },
  publisher: { '@id': `${SITE.url}/#organization` },
  speakable: {
    '@type': 'SpeakableSpecification',
    cssSelector: ['h1', 'h2', '[data-speakable]', 'p.lead'],
    xpath: ['/html/head/title', "/html/head/meta[@name='description']/@content"],
  },
});

export const breadcrumbSchema = (crumbs = []) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: absolute(crumb.path),
  })),
});

export const serviceSchema = ({ name, description, path }) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  description,
  url: absolute(path),
  serviceType: name,
  provider: { '@id': `${SITE.url}/#organization` },
  areaServed: { '@type': 'Country', name: 'Switzerland' },
  availableChannel: {
    '@type': 'ServiceChannel',
    serviceUrl: absolute(path),
    servicePhone: SITE.phone,
  },
});

export const faqSchema = (faqs = []) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  inLanguage: 'en-CH',
  speakable: {
    '@type': 'SpeakableSpecification',
    cssSelector: ['[data-speakable-faq]', '.faq-question', '.faq-answer'],
  },
  mainEntity: faqs.map((item) => ({
    '@type': 'Question',
    name: item.q ?? item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a ?? item.answer,
      inLanguage: 'en-CH',
    },
  })),
});

export const articleSchema = (post) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: post.title,
  description: post.excerpt,
  image: post.featuredImage,
  datePublished: post.date,
  dateModified: post.date,
  wordCount: post.content ? String(post.content).split(/\s+/).length : undefined,
  keywords: post.tags?.join(', '),
  articleSection: post.category,
  inLanguage: 'en-CH',
  author: {
    '@type': 'Person',
    name: post.author?.name,
    jobTitle: post.author?.title,
    description: post.author?.bio,
  },
  publisher: { '@id': `${SITE.url}/#organization` },
  mainEntityOfPage: { '@type': 'WebPage', '@id': absolute(`/blog/${post.slug}`) },
});

export default Seo;
