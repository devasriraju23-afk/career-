/**
 * DashboardLayout — wraps all dashboard pages.
 * Performs auth guard redirect and renders sidebar + main.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../AuthContext';
import Sidebar from './Sidebar';

export default function DashboardLayout({ children, title }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="page-gradient min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-white/30 text-sm">Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0a0a14]">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <header className="sticky top-0 z-10 px-8 py-4
                           bg-[#0a0a14]/80 backdrop-blur-md
                           border-b border-white/[0.04]">
          <div className="flex items-center justify-between">
            <h1 className="font-display font-bold text-lg text-white tracking-tight">
              {title}
            </h1>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
              <span className="text-white/30 text-xs">AI engine online</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
