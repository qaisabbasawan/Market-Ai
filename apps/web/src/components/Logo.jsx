import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/*
  The logo assets live in /public and are served from site root, so we
  reference them by absolute path rather than importing them — Vite serves
  /public verbatim and doesn't need to rewrite the URL.
*/
const LOGO_URL = '/logo.png';
const ICON_URL = '/icon-192.png';

/**
 * Logo — the Market Ai Switzerland wordmark.
 *
 * `compact` renders only the Swiss-cross M glyph (for tight spaces like the
 * mobile header and the collapsed sidebar); the default renders the full
 * horizontal lockup. The PNG is trimmed and padded upstream so no extra
 * whitespace comes along with it.
 */
const Logo = ({ className, onClick, compact = false }) => (
  <Link
    to="/"
    onClick={onClick}
    aria-label="Market Ai Switzerland — home"
    className={cn('group inline-flex items-center', className)}
  >
    {compact ? (
      <img
        src={ICON_URL}
        width={192}
        height={192}
        alt="Market Ai Switzerland"
        decoding="async"
        fetchPriority="high"
        className="h-[72px] w-[72px] shrink-0 object-contain transition-transform duration-500 ease-out group-hover:scale-105"
      />
    ) : (
      <img
        src={LOGO_URL}
        width={1200}
        height={421}
        alt="Market Ai Switzerland"
        decoding="async"
        fetchPriority="high"
        className="h-[72px] w-auto shrink-0 object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02] sm:h-20"
      />
    )}
  </Link>
);

export default Logo;
