import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LevoraLogo } from './LevoraLogo';
import { 
  LayoutDashboard, 
  Store, 
  Users, 
  Settings, 
  LogOut, 
  Globe,
  PlusCircle,
  Menu as MenuIcon,
  ChefHat,
  ShoppingBag,
  TrendingUp,
  Sparkles,
  X,
  Tag,
  Palette,
  QrCode,
  MessageSquare,
  Package,
  Sun,
  Moon
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '../contexts/AuthContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  type: 'admin' | 'owner';
}

export default function Sidebar({ type }: SidebarProps) {
  const { t, i18n } = useTranslation();
  const { logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('system-theme') || 'light';
  });

  React.useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('system-theme', nextTheme);
    window.dispatchEvent(new Event('system-theme-changed'));
  };

  const adminLinks = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    { to: '/admin/dashboard/restaurants', icon: Store, label: t('management', 'Directory') },
    { to: '/admin/dashboard/website-builder', icon: Globe, label: 'أداة بناء الموقع 🌐' },
    { to: '/admin/dashboard/settings', icon: Settings, label: t('settings') },
  ];

  const ownerLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    { to: '/dashboard/pos', icon: ShoppingBag, label: 'نظام الكاشير 🛎️' },
    { to: '/dashboard/financials', icon: TrendingUp, label: 'المالية 💰' },
    { to: '/dashboard/inventory', icon: Package, label: 'إدارة المخزون 📦' },
    { to: '/dashboard/menu-builder', icon: Palette, label: 'تخصيص المنيو 🎨' },
    { to: '/dashboard/staff', icon: Users, label: t('staff', 'Staff') },
    { to: '/dashboard/qr-tables', icon: QrCode, label: 'QR الطاولات' },
    { to: '/dashboard/chats', icon: MessageSquare, label: 'محادثات الزبائن 💬' },
    { to: '/dashboard/insights', icon: Sparkles, label: t('insights') },
    { to: '/dashboard/settings', icon: Settings, label: t('settings') },
  ];

  const links = type === 'admin' ? adminLinks : ownerLinks;

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'en' ? 'ar' : 'en');
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 right-4 z-[100] p-3 bg-brand-orange text-white rounded-xl shadow-md"
      >
        {isOpen ? <X size={20} /> : <MenuIcon size={20} />}
      </button>

      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/40 z-[90]"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div className={cn(
        "fixed lg:static inset-y-0 right-0 h-full bg-brand-gray border-l border-border-main flex flex-col w-64 p-6 shadow-sm transition-transform duration-100 z-[95] lg:translate-x-0",
        isOpen ? "translate-x-0" : "translate-x-full"
      )}>
        <div className="flex items-center gap-3 mb-10 px-2 pt-12 lg:pt-0">
          <LevoraLogo showText={true} size={42} />
        </div>

        <nav className="flex-1 space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm",
                isActive 
                  ? "bg-brand-orange/10 text-brand-orange" 
                  : "text-text-muted hover:bg-brand-gray/50 hover:text-text-main"
              )}
              end={link.to === '/admin/dashboard' || link.to === '/dashboard'}
            >
              <link.icon size={18} />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-6 border-t border-border-main flex flex-col gap-2">
          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-text-muted hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all font-bold text-sm cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun size={18} className="text-amber-500 animate-pulse" />
            ) : (
              <Moon size={18} className="text-indigo-500" />
            )}
            <span>{theme === 'dark' ? 'الوضع المضيء ☀️' : 'الوضع الداكن 🌙'}</span>
          </button>

          <button
            onClick={async () => {
              const profile = JSON.parse(localStorage.getItem('cached_profile') || '{}');
              const isDemo = profile.isDemo === true;
              if (window.confirm(isDemo ? 'هل أنت متأكد من إنهاء التجربة؟ سيتم حذف جميع بيانات الديمو.' : 'هل تريد تسجيل الخروج؟')) {
                try {
                  await logout();
                  window.location.href = '/';
                } catch (e) {
                  window.location.href = '/';
                }
              }
            }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 transition-all font-bold text-sm cursor-pointer"
          >
            <LogOut size={18} />
            <span>{t('logout', 'خروج')}</span>
          </button>

          <div className="mt-auto px-4 py-6 border-t border-border-main">
            <div className="text-[10px] text-text-muted font-black leading-relaxed text-center tracking-wide">
              © 2026 Levora ARABIA. All Rights Reserved.
              <br />
              Owned and Developed by Saeed Abu Zeid.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
