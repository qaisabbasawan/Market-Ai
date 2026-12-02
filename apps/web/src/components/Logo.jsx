import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/*
  The logo assets live in /public and are served from site root, so we
  reference them by absolute path rather than importing them — Vite serves
  /public verbatim and doesn't need to rewrite the URL.

  Two horizontal lockups ship: the dark-theme version (white "Market"
  wordmark) and the light-theme version (deep-navy "Market" wordmark).
  Both are rendered; CSS swaps which one is visible based on the `.dark`
  class on <html>, so the correct lockup paints with the header and
  theme switches don't flash the wrong one.
*/
const LOGO_URL_DARK = '/logo.png';
const LOGO_URL_LIGHT = '/logo-light.png';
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
      <>
        {/* Light-theme lockup (dark navy wordmark). Visible by default; hidden when .dark is on <html>. */}
        <img
          src={LOGO_URL_LIGHT}
          width={1200}
          height={403}
          alt="Market Ai Switzerland"
          decoding="async"
          fetchPriority="high"
          className="block h-[72px] w-auto shrink-0 object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02] dark:hidden sm:h-20"
        />
        {/* Dark-theme lockup (white wordmark). Hidden by default; visible when .dark is on <html>. */}
        <img
          src={LOGO_URL_DARK}
          width={1200}
          height={421}
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
          className="hidden h-[72px] w-auto shrink-0 object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02] dark:block sm:h-20"
        />
      </>
    )}
  </Link>
);

export default Logo;
