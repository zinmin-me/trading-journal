'use client';

import {useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {SignOutButton} from '@/components/sign-out-button';
import {
  ArrowLeftRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  FileUp,
  LayoutDashboard,
  LibraryBig,
  LockKeyhole,
  MoreHorizontal,
  Plus,
  Settings,
  Wallet,
  X,
} from 'lucide-react';

const items = [
  ['/dashboard', 'Dashboard', LayoutDashboard, 'Overview'],
  ['/trades', 'Trades', ArrowLeftRight, 'Journal'],
  ['/calendar', 'Calendar', CalendarDays, 'Journal'],
  ['/journal', 'Journal', BookOpen, 'Journal'],
  ['/analytics', 'Analytics', ChartNoAxesCombined, 'Insights'],
  ['/playbook', 'Playbook', LibraryBig, 'Insights'],
  ['/accounts', 'Accounts', Wallet, 'Manage'],
  ['/import', 'Import', FileUp, 'Manage'],
  ['/settings', 'Settings', Settings, 'Manage'],
] as const;

const sectionLabels = ['Overview', 'Journal', 'Insights', 'Manage'] as const;

function isActive(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`);
}

export function Nav({mobile = false}: {mobile?: boolean}) {
  const path = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  if (mobile) {
    const primaryItems = items.filter(([href]) => ['/dashboard', '/trades', '/calendar', '/journal'].includes(href));
    const moreItems = items.filter(([href]) => !primaryItems.some(([primaryHref]) => primaryHref === href));
    const moreActive = moreItems.some(([href]) => isActive(path, href));

    return (
      <>
        <nav className="mobile-nav" aria-label="Primary navigation">
          {primaryItems.map(([href, label, Icon]) => (
            <Link key={href} href={href} className={isActive(path, href) ? 'active' : ''}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
          <button
            type="button"
            className={moreActive || moreOpen ? 'active' : ''}
            aria-expanded={moreOpen}
            aria-controls="mobile-more-navigation"
            onClick={() => setMoreOpen(open => !open)}
          >
            <MoreHorizontal aria-hidden="true" />
            <span>More</span>
          </button>
        </nav>
        {moreOpen && <>
          <button className="mobile-nav-backdrop" type="button" aria-label="Close more navigation" onClick={() => setMoreOpen(false)} />
          <section className="mobile-nav-sheet" id="mobile-more-navigation" aria-label="More navigation">
            <div className="mobile-nav-sheet-head">
              <div><span>Tradeon</span><strong>More</strong></div>
              <button type="button" aria-label="Close more navigation" onClick={() => setMoreOpen(false)}><X aria-hidden="true" /></button>
            </div>
            <div className="mobile-nav-sheet-grid">
              {moreItems.map(([href, label, Icon]) => (
                <Link key={href} href={href} className={isActive(path, href) ? 'active' : ''} onClick={() => setMoreOpen(false)}>
                  <span><Icon aria-hidden="true" /></span>
                  <strong>{label}</strong>
                </Link>
              ))}
            </div>
            <SignOutButton className="mobile-nav-signout" />
          </section>
        </>}
      </>
    );
  }

  return (
    <nav className="sidebar-nav" aria-label="Primary navigation">
      {sectionLabels.map(section => (
        <div className="nav-section" key={section}>
          <div className="nav-label">{section}</div>
          <div className="nav-group">
            {items.filter(item => item[3] === section).map(([href, label, Icon]) => (
              <Link key={href} href={href} className={`nav-link ${isActive(path, href) ? 'active' : ''}`}>
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

const pageNames: Record<string, string> = {
  dashboard: 'Dashboard',
  trades: 'Trade journal',
  calendar: 'Calendar',
  journal: 'Daily journal',
  analytics: 'Analytics',
  playbook: 'Playbook',
  accounts: 'Accounts',
  import: 'Data import',
  settings: 'Settings',
};

export function WorkspaceHeader() {
  const path = usePathname();
  const segment = path.split('/').filter(Boolean)[0] ?? 'dashboard';
  const title = pageNames[segment] ?? 'Workspace';

  return (
    <header className="topbar">
      <div className="topbar-context">
        <span className="topbar-kicker">Tradeon</span>
        <span className="topbar-separator" aria-hidden="true">/</span>
        <strong>{title}</strong>
      </div>
      <div className="topbar-right">
        <span className="privacy-status"><LockKeyhole aria-hidden="true" /> Private workspace</span>
        <Link className="quick-add" href="/trades/new"><Plus aria-hidden="true" /> Quick trade</Link>
      </div>
    </header>
  );
}
