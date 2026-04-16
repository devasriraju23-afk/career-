/**
 * Sidebar navigation for the dashboard layout.
 */
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../AuthContext';
import {
  LayoutDashboard, User, Cpu, FileText,
  LogOut, Zap, ChevronRight, Settings
} from 'lucide-react';
import clsx from 'clsx';

const NAV = [
  { href: '/dashboard',          icon: LayoutDashboard, label: 'Dashboard'      },
  { href: '/dashboard/profile',  icon: User,            label: 'My Profile'     },
  { href: '/dashboard/skills',   icon: Cpu,             label: 'Skills & Analysis' },
  { href: '/dashboard/report',   icon: FileText,        label: 'Career Report'  },
];

export default function Sidebar() {
  const router  = useRouter();
  const { user, logout } = useAuth();

  const initials = user?.name
    ? user.name.split(' ').map(p => p[0]).join('').slice(0,2).toUpperCase()
    : '?';

  return (
    <aside className="w-64 shrink-0 flex flex-col h-screen sticky top-0
                       bg-[#0d0d1c] border-r border-white/[0.05]">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-white/[0.05]">
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 shadow-glow flex items-center justify-center
                          group-hover:shadow-glow-lg transition-shadow">
            <Zap className="w-4 h-4 text-white" fill="currentColor" />
          </div>
          <div>
            <p className="font-display font-bold text-white text-sm leading-tight">Career AI</p>
            <p className="text-white/30 text-xs">Skill Intelligence</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = router.pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group',
                active
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/25'
                  : 'text-white/50 hover:text-white hover:bg-white/[0.05]'
              )}
            >
              <Icon className={clsx(
                'w-4 h-4 shrink-0 transition-colors',
                active ? 'text-indigo-400' : 'text-white/40 group-hover:text-white/70'
              )} />
              <span className="text-sm font-medium">{label}</span>
              {active && (
                <ChevronRight className="w-3 h-3 ml-auto text-indigo-400/60" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="px-3 py-4 border-t border-white/[0.05] space-y-1">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.03]">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/40 border border-indigo-500/30
                          flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-indigo-300 font-display">{initials}</span>
          </div>
          <div className="overflow-hidden">
            <p className="text-white text-xs font-semibold truncate">{user?.name}</p>
            <p className="text-white/30 text-xs truncate">{user?.email}</p>
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                     text-white/40 hover:text-red-400 hover:bg-red-500/10
                     transition-all duration-150 text-sm font-medium"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
