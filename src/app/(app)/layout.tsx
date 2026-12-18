import {Suspense} from 'react';
import {requireUser} from '@/lib/auth';
import {Nav, WorkspaceHeader} from '@/components/nav';
import {Brand} from '@/components/brand';
import {Toast} from '@/components/toast';
import {SignOutButton} from '@/components/sign-out-button';

export const dynamic = 'force-dynamic';

export default async function AppLayout({children}: {children: React.ReactNode}) {
  const {user} = await requireUser();
  const name = user.display_name || user.email.split('@')[0] || 'Trader';
  const initial = name.slice(0, 1).toUpperCase();

  return (
    <div className="app-shell" data-theme={user.appearance}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Brand href="/dashboard" />
        <Nav />
        <div className="sidebar-bottom">
          <SignOutButton profile={{name, email: user.email, initial}} />
        </div>
      </aside>
      <div className="main">
        <WorkspaceHeader />
        <main className="content" id="main-content">{children}</main>
        <Suspense><Toast /></Suspense>
        <Nav mobile />
      </div>
    </div>
  );
}
