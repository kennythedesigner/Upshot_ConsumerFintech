/** Brand, the screens you can move between, and the theme switch (D65). */
import { ThemeSwitch } from './ThemeSwitch';
import { Brand } from './Brand';

export type NavItem = 'dashboard' | 'compare' | 'onboarding';

/**
 * The wordmark leaves the app for the marketing site, the way a logo
 * usually behaves (Kennedi's call, 2026-11-29). The dashboard is still
 * one click away in the nav, so nothing is lost by giving the brand its
 * conventional job.
 */
const SITE_URL = 'https://upshotpm.app';

export function TopBar({ current }: { current: NavItem | null }) {
  return (
    <header className="topbar">
      <a className="brand" href={SITE_URL} aria-label="Upshot, UX ROI calculator. Go to the Upshot home page.">
        <Brand className="wordmark" decorative />
        <span className="brand-sep" aria-hidden="true" />
        <span className="brand-desc">UX ROI calculator</span>
      </a>
      <nav className="nav" aria-label="Screens">
        <a className="nav-link" href="#dashboard" aria-current={current === 'dashboard' ? 'page' : undefined}>
          Dashboard
        </a>
        <a className="nav-link" href="#compare" aria-current={current === 'compare' ? 'page' : undefined}>
          Compare
        </a>
        {/* D52c: the goal list has to be editable later. A list you can only
            set once would be worse than no list. */}
        <a className="nav-link" href="#onboarding" aria-current={current === 'onboarding' ? 'page' : undefined}>
          Setup
        </a>
      </nav>
      <ThemeSwitch />
    </header>
  );
}
