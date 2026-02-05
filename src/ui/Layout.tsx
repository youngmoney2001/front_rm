import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

const navItems = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/club', label: 'My Club' },
  { path: '/career/coach', label: 'Coach Career' },
  { path: '/inbox', label: 'Inbox' },
  { path: '/squad', label: 'Squad' },
  { path: '/tactics', label: 'Tactics' },
  { path: '/academy', label: 'Academy' },
  { path: '/league', label: 'League' },
  { path: '/calendar', label: 'Calendar' },
  { path: '/medical', label: 'Medical' },
  { path: '/staff', label: 'Staff' },
  { path: '/finances', label: 'Finances' },
  { path: '/transfers', label: 'Transfers' },
  { path: '/press', label: 'Press' }
];

export const Layout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const hideSidebar =
    location.pathname === '/landing' ||
    (location.pathname.startsWith('/career') && !location.pathname.startsWith('/career/coach'));

  if (hideSidebar) {
    return <main className="content">{children}</main>;
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">YAZZI FM</div>
        <nav className="nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={location.pathname.startsWith(item.path) ? 'nav-item active' : 'nav-item'}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
};

