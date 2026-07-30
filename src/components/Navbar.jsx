import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Droplets, Bell, LogOut, Search as SearchIcon, Moon, Sun, Menu, X, CalendarDays, LayoutDashboard } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../context/ToastContext';

const Navbar = () => {
  const { user, logout, theme, toggleTheme, language } = useAuth();
  const { notifications } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (logoutError) {
      showToast(logoutError.message, 'error');
    }
  };

  const t = (en, hi) => (language === 'en' ? en : hi);
  const canSearchBlood = !user || user.role === 'seeker';
  const links = [
    ...(canSearchBlood ? [{ to: '/search', label: t('Find blood', 'रक्त खोजें'), icon: SearchIcon }] : []),
    { to: '/camps', label: t('Camps', 'शिविर'), icon: CalendarDays },
    ...(user?.role === 'seeker' ? [{ to: '/my-requests', label: t('My requests', 'मेरे अनुरोध'), icon: LayoutDashboard }] : []),
    ...(user?.role === 'donor' ? [{ to: '/donor', label: t('Dashboard', 'डैशबोर्ड'), icon: LayoutDashboard }] : []),
    ...(user?.role === 'bank' ? [{ to: '/bank', label: t('Bank panel', 'बैंक पैनल'), icon: LayoutDashboard }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: t('Admin panel', 'एडमिन पैनल'), icon: LayoutDashboard }] : [])
  ];

  const navLinkClass = ({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`;

  const closeMenu = () => setMenuOpen(false);
  const unreadCount = notifications.filter((notification) => notification.userId === user?.id && !notification.read).length;

  return (
    <nav className="app-nav sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex h-[72px] items-center justify-between gap-2 sm:gap-4">
          <Link to="/" onClick={closeMenu} className="flex shrink-0 items-center gap-2 sm:gap-3 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 shadow-md shadow-red-900/15 group-hover:-rotate-6 sm:h-10 sm:w-10">
              <Droplets className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">LifeLink</span>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={navLinkClass}>
                <Icon size={16} /> {label}
              </NavLink>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t('Toggle color theme', 'थीम बदलें')}
              title={t('Toggle theme', 'थीम बदलें')}
              className="nav-icon-button"
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            {user ? (
              <div className="flex items-center gap-1 sm:gap-2">
                <Link to="/notifications" aria-label={t('Notifications', 'सूचनाएं')} title={t('Notifications', 'सूचनाएं')} className="nav-icon-button relative">
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout} 
                  aria-label={t('Sign out', 'लॉग आउट')}
                  title={t('Sign out', 'लॉग आउट')}
                  className="nav-icon-button border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700 hover:text-white"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="inline-flex min-h-11 items-center rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-700 sm:px-5">
                {t('Login', 'लॉगिन')}
              </Link>
            )}
            <button
              type="button"
              className="nav-icon-button lg:hidden"
              aria-label={menuOpen ? t('Close navigation', 'मेनू बंद करें') : t('Open navigation', 'मेनू खोलें')}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="mobile-nav lg:hidden">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} onClick={closeMenu} className={navLinkClass}>
                <Icon size={17} /> {label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
