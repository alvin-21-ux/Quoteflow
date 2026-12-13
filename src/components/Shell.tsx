import type { ReactNode } from 'react';
import { href, paths, type Route } from '../lib/router';
import { useStore } from '../store';
import { Icon, type IconName } from './Icon';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  active: (r: Route) => boolean;
}

const NAV: NavItem[] = [
  { to: paths.dashboard, label: 'Dashboard', icon: 'dashboard', active: (r) => r.name === 'dashboard' },
  {
    to: paths.quotes,
    label: 'Quotes',
    icon: 'file',
    active: (r) => r.name === 'quotes' || r.name === 'quote' || r.name === 'edit',
  },
  { to: paths.settings, label: 'Settings', icon: 'sliders', active: (r) => r.name === 'settings' },
];

export function Shell({ route, children }: { route: Route; children: ReactNode }) {
  const { data } = useStore();
  const business = data.settings.business.name || 'Your business';
  const initial = business.trim().charAt(0).toUpperCase() || 'Q';

  return (
    <div className="app">
      {/* Desktop / tablet sidebar */}
      <aside className="sidebar no-print">
        <a className="brand" href={href(paths.dashboard)}>
          <span className="brand-mark">
            <Icon name="sparkle" size={20} />
          </span>
          <span className="brand-name">QuoteFlow</span>
        </a>

        <a className="btn btn-primary btn-block" href={href(paths.newQuote)}>
          <Icon name="plus" size={18} />
          New quote
        </a>

        <nav className="side-nav" aria-label="Main">
          {NAV.map((item) => (
            <a
              key={item.to}
              href={href(item.to)}
              className={`side-link${item.active(route) ? ' is-active' : ''}`}
              aria-current={item.active(route) ? 'page' : undefined}
            >
              <Icon name={item.icon} size={19} />
              {item.label}
            </a>
          ))}
        </nav>

        <div className="side-footer">
          <div className="avatar" aria-hidden="true">
            {initial}
          </div>
          <div className="side-footer-text">
            <strong title={business}>{business}</strong>
            <span>Saved in this browser</span>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="topbar no-print">
        <a className="brand" href={href(paths.dashboard)}>
          <span className="brand-mark">
            <Icon name="sparkle" size={18} />
          </span>
          <span className="brand-name">QuoteFlow</span>
        </a>
        <span className="topbar-biz" title={business}>
          {business}
        </span>
      </header>

      <main className="main" id="main">
        <div className="main-inner">{children}</div>
      </main>

      {/* Mobile bottom navigation */}
      <nav className="bottom-nav no-print" aria-label="Main">
        <a
          href={href(paths.dashboard)}
          className={`bn-link${route.name === 'dashboard' ? ' is-active' : ''}`}
        >
          <Icon name="dashboard" size={22} />
          <span>Home</span>
        </a>
        <a
          href={href(paths.quotes)}
          className={`bn-link${NAV[1].active(route) ? ' is-active' : ''}`}
        >
          <Icon name="file" size={22} />
          <span>Quotes</span>
        </a>
        <a
          href={href(paths.newQuote)}
          className={`bn-link bn-new${route.name === 'new' ? ' is-active' : ''}`}
          aria-label="New quote"
        >
          <span className="bn-fab">
            <Icon name="plus" size={24} />
          </span>
          <span>New</span>
        </a>
        <a
          href={href(paths.settings)}
          className={`bn-link${route.name === 'settings' ? ' is-active' : ''}`}
        >
          <Icon name="sliders" size={22} />
          <span>Settings</span>
        </a>
      </nav>
    </div>
  );
}
