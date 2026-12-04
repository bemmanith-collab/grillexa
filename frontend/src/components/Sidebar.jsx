import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChannelAccess } from '../lib/channelAccess';
import { useTeamChatUnread } from '../lib/teamChatUnread';
import {
  LayoutDashboard,
  BarChart3,
  Banknote,
  Wallet,
  Package,
  PackageCheck,
  Handshake,
  Tag,
  ScrollText,
  TrendingUp,
  Store,
  Users,
  MessageCircle,
  MessagesSquare,
  LogOut,
  KeyRound,
  MoreHorizontal,
  Menu,
  X,
} from 'lucide-react';
import logoIcon from '../assets/grillexa-icon.png';
import ChangePasswordModal from './ChangePasswordModal';
import InstallAppButton from './InstallAppButton';
import NotificationsButton from './NotificationsButton';

const ROLE_LABELS = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SALES: 'Sales',
};

const ALL = 'ADMIN MANAGER SALES';
const STAFF = 'ADMIN MANAGER';

// One definition drives both layouts: the desktop sidebar lists all of these,
// the phone tab bar shows the first four and files the rest under More.
// `short` is the tab-bar label, where there's room for one word.
const NAV = [
  { to: '/', end: true, icon: LayoutDashboard, label: 'My Dashboard', short: 'Home', roles: ALL },
  { to: '/stock', icon: BarChart3, label: "Today's Stock", short: 'Stock', roles: ALL },
  { to: '/deliver-to-store', icon: PackageCheck, label: 'Deliver to Store', short: 'Deliver', roles: ALL },
  { to: '/settle-consignment', icon: Handshake, label: 'Settle Consignment', short: 'Settle', roles: ALL },
  { to: '/direct-sale', icon: Wallet, label: 'Direct Sale', short: 'Sale', roles: ALL },
  { to: '/sales', icon: Banknote, label: 'Sales', roles: ALL },
  { to: '/dispatches', icon: Package, label: 'Dispatches', roles: STAFF },
  { to: '/products', icon: Tag, label: 'Products', roles: STAFF },
  { to: '/stock-history', icon: ScrollText, label: 'Stock History', roles: STAFF },
  { to: '/reports', icon: TrendingUp, label: 'Reports', roles: 'ADMIN' },
  // Everyone: a salesperson standing outside a new shop is the person who can
  // capture its pin, so they need the page. What they can do there is still
  // narrower — see the isAdmin gates in Stores.jsx.
  { to: '/stores', icon: Store, label: 'Stores', roles: ALL },
  { to: '/users', icon: Users, label: 'Users', roles: 'ADMIN' },
  // Everyone. The room is the whole staff, and the badge is the only reason
  // most people will open it.
  { to: '/team-chat', icon: MessagesSquare, label: 'Team Chat', short: 'Chat', roles: ALL, badge: 'chat' },
];

// Not in NAV: role is not what decides this one. Only the addresses in
// WHATSAPP_AUTHORS may write for the customer channel, and the browser cannot
// see that list — so the entry is appended only once the server has confirmed
// this account is on it. Four of the five Admins never see it.
const CHANNEL_LINK = { to: '/whatsapp', icon: MessageCircle, label: 'WhatsApp', short: 'Posts' };

// Five, not four: the dashboard took a tab and pushing Direct Sale into the
// More sheet would put a till behind two taps. The bar is sized for six
// columns (five plus More) in index.css.
const PRIMARY_COUNT = 5;

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  // Browser tabs get the website's sidebar as a drawer; the installed app gets
  // the bottom tab bar instead. CSS picks between them on display-mode, so
  // both are always rendered.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  // Close the More sheet on any route change, including the back button.
  useEffect(() => {
    setMoreOpen(false);
    setDrawerOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  // Sales can never be on the allowlist, so do not spend a refused request
  // on every page load for most of the staff.
  const channel = useChannelAccess({ enabled: user.role !== 'SALES' });
  const chat = useTeamChatUnread();
  const items = NAV.filter((item) => item.roles.includes(user.role))
    .concat(channel.state === 'allowed' ? [CHANNEL_LINK] : []);
  const primary = items.slice(0, PRIMARY_COUNT);
  const rest = items.slice(PRIMARY_COUNT);
  // True when something folded under More is asking for attention.
  const restUnread = rest.some((item) => item.badge === 'chat') && chat.unread > 0;
  const onMoreRoute = rest.some((item) => location.pathname === item.to);

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Awaited: logout now clears the cookie server-side, and navigating before
  // that lands would leave a valid session cookie behind on the device.
  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <>
      <div className="mobile-topbar">
        <button
          type="button"
          className="hamburger-btn"
          aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen((v) => !v)}
        >
          {drawerOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <div className="sidebar-brand">
          <img src={logoIcon} alt="" className="sidebar-logo" />
          <span className="sidebar-brand-name">Grillexa</span>
        </div>
      </div>

      {drawerOpen && <div className="sidebar-backdrop" onClick={() => setDrawerOpen(false)} />}

      {/* Desktop rail, and — in a phone browser tab — the slide-in drawer. */}
      <aside className={`sidebar${drawerOpen ? ' sidebar-mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <img src={logoIcon} alt="" className="sidebar-logo" />
          <span className="sidebar-brand-name">Grillexa</span>
        </div>

        <nav className="sidebar-nav">
          {items.map(({ to, end, icon: Icon, label, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >
              <Icon className="sidebar-link-icon" size={18} strokeWidth={1.8} />
              <span className="sidebar-link-label">{label}</span>
              {badge === 'chat' && chat.unread > 0 && (
                <span className="sidebar-badge" aria-label={`${chat.unread} unread`}>
                  {chat.unread > 99 ? '99+' : chat.unread}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Desktop's equivalent of the More sheet's install button — Chrome
            offers this from an icon in the address bar that is easy to miss. */}
        <InstallAppButton className="btn-secondary sidebar-install" />
        <NotificationsButton className="btn-secondary sidebar-install" />

        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user.name}</div>
            <div className="sidebar-user-role">
              <span className={`role-pill role-${user.role.toLowerCase()}`}>{ROLE_LABELS[user.role]}</span>
            </div>
          </div>
          <button className="logout-btn" title="Change password" aria-label="Change password" onClick={() => setChangePasswordOpen(true)}>
            <KeyRound size={18} strokeWidth={1.8} />
          </button>
          <button className="logout-btn" title="Log out" aria-label="Log out" onClick={handleLogout}>
            <LogOut size={18} strokeWidth={1.8} />
          </button>
        </div>
      </aside>

      {/* Phone only. The sections a shift actually uses, plus More for the
          rest — which is also what stops an admin's twelve links overflowing
          a screen the way the old drawer did. */}
      <nav className="tabbar" aria-label="Sections">
        {primary.map(({ to, end, icon: Icon, label, short }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) => `tabbar-item${isActive ? ' active' : ''}`}
          >
            <Icon size={21} strokeWidth={1.8} />
            <span>{short}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={`tabbar-item${moreOpen || onMoreRoute ? ' active' : ''}`}
          aria-expanded={moreOpen}
          aria-label="More sections"
          onClick={() => setMoreOpen((v) => !v)}
        >
          <MoreHorizontal size={21} strokeWidth={1.8} />
          <span>More</span>
          {restUnread && <span className="tabbar-dot" aria-label={`${chat.unread} unread messages`} />}
        </button>
      </nav>

      {moreOpen && (
        <div className="more-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="more-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="More sections">
            <div className="more-head">
              <div className="sidebar-user">
                <div className="avatar">{initials}</div>
                <div className="sidebar-user-info">
                  <div className="sidebar-user-name">{user.name}</div>
                  <div className="sidebar-user-role">
                    <span className={`role-pill role-${user.role.toLowerCase()}`}>{ROLE_LABELS[user.role]}</span>
                  </div>
                </div>
              </div>
              <button className="logout-btn" aria-label="Close" onClick={() => setMoreOpen(false)}>
                <X size={20} strokeWidth={1.8} />
              </button>
            </div>

            <div className="more-grid">
              {rest.map(({ to, icon: Icon, label, badge }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `more-item${isActive ? ' active' : ''}`}>
                  <Icon size={19} strokeWidth={1.8} />
                  <span>{label}</span>
                  {badge === 'chat' && chat.unread > 0 && (
                    <span className="sidebar-badge" aria-label={`${chat.unread} unread`}>
                      {chat.unread > 99 ? '99+' : chat.unread}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>

            <InstallAppButton className="btn-primary more-install" />
            {/* The phone is the device that matters here — it is the one in a
                pocket when someone else adds a shop. */}
            <NotificationsButton className="btn-secondary more-install" />

            <div className="more-actions">
              <button type="button" className="btn-secondary" onClick={() => { setMoreOpen(false); setChangePasswordOpen(true); }}>
                <KeyRound size={16} strokeWidth={1.8} /> Change password
              </button>
              <button type="button" className="btn-secondary" onClick={handleLogout}>
                <LogOut size={16} strokeWidth={1.8} /> Log out
              </button>
            </div>
          </div>
        </div>
      )}

      {changePasswordOpen && <ChangePasswordModal onClose={() => setChangePasswordOpen(false)} />}
    </>
  );
}
