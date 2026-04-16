/**
 * Dashboard Home — shows welcome banner, stats, and AI career recommendations.
 * Protected route: redirects to login if not authenticated.
 */
import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import CareerCard from '../../components/dashboard/CareerCard';
import { StatCard, EmptyState, Spinner, SectionHeader } from '../../components/ui';
import { useAuth } from '../../components/AuthContext';
import { recommendAPI, userAPI, getErrorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import { Cpu, TrendingUp, Target, Award, RefreshCw, Zap, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function Dashboard() {
  const { user } = useAuth();
  const [recs,     setRecs]     = useState([]);
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [summary,  setSummary]  = useState('');
  const [analyzed, setAnalyzed] = useState(false);

  const fetchRecommendations = async () => {
    if (!user?.skills?.length) return;
    setLoading(true);
    try {
      const [recRes, statRes] = await Promise.all([
        recommendAPI.getFromProfile(),
        userAPI.getStats(),
      ]);
      setRecs(recRes.data.recommendations || []);
      setSummary(recRes.data.analysis_summary || '');
      setStats(statRes.data);
      setAnalyzed(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch on mount if user has skills
  useEffect(() => {
    if (user?.skills?.length && !analyzed) {
      fetchRecommendations();
    }
  }, [user]);

  const topMatch = recs[0]?.match_percentage ?? 0;
  const skillCount = user?.skills?.length ?? 0;

  return (
    <DashboardLayout title="Dashboard">
      <div className="max-w-5xl mx-auto space-y-8">

        {/* ── Welcome banner ──────────────────────────────────────────── */}
        <div className="glass-card p-6 relative overflow-hidden">
          {/* Decorative glow */}
          <div className="absolute -right-12 -top-12 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-8 -bottom-8 w-48 h-48 bg-violet-600/08 rounded-full blur-3xl pointer-events-none" />

          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-white/40 text-sm mb-1">Welcome back 👋</p>
              <h2 className="font-display font-bold text-2xl text-white">{user?.name}</h2>
              {summary ? (
                <p className="text-white/50 text-sm mt-2 max-w-xl leading-relaxed">{summary}</p>
              ) : (
                <p className="text-white/30 text-sm mt-2">
                  {skillCount > 0
                    ? 'Click Refresh Analysis to get your career recommendations.'
                    : 'Add skills to your profile to get started with AI recommendations.'}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              {skillCount === 0 && (
                <Link href="/dashboard/skills" className="btn-primary flex items-center gap-2 text-sm">
                  Add Skills
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
              <button
                onClick={fetchRecommendations}
                disabled={loading || skillCount === 0}
                className="btn-secondary flex items-center gap-2 text-sm"
              >
                {loading ? <Spinner size="sm" /> : <RefreshCw className="w-4 h-4" />}
                {loading ? 'Analyzing…' : 'Refresh Analysis'}
              </button>
            </div>
          </div>
        </div>

        {/* ── Stats row ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="stagger-child">
            <StatCard
              icon={Cpu}
              label="Skills Added"
              value={skillCount}
              sub="in your profile"
              color="indigo"
            />
          </div>
          <div className="stagger-child">
            <StatCard
              icon={Target}
              label="Top Match"
              value={analyzed ? `${topMatch}%` : '—'}
              sub="highest career match"
              color="emerald"
            />
          </div>
          <div className="stagger-child">
            <StatCard
              icon={TrendingUp}
              label="Careers Matched"
              value={recs.length}
              sub="AI recommendations"
              color="violet"
            />
          </div>
          <div className="stagger-child">
            <StatCard
              icon={Award}
              label="Profile Score"
              value={stats ? `${stats.profile_completeness}%` : '—'}
              sub="completeness"
              color="amber"
            />
          </div>
        </div>

        {/* ── Career Recommendations ───────────────────────────────── */}
        <div>
          <SectionHeader
            title="AI Career Recommendations"
            description="Matched to your skills using cosine similarity & TF-IDF analysis"
            action={
              recs.length > 0 && (
                <Link href="/dashboard/report" className="btn-ghost text-sm flex items-center gap-1.5">
                  Download Report
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )
            }
          />

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                  <Zap className="w-7 h-7 text-indigo-400 animate-pulse" fill="currentColor" />
                </div>
                <div className="absolute -inset-1 rounded-2xl border border-indigo-500/20 animate-ping" />
              </div>
              <p className="text-white/40 text-sm">AI is analyzing your skill profile…</p>
            </div>
          ) : recs.length > 0 ? (
            <div className="space-y-4">
              {recs.map((career, i) => (
                <div key={career.role} className="stagger-child">
                  <CareerCard career={career} rank={i} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Zap}
              title={skillCount > 0 ? 'Click Refresh Analysis' : 'No skills added yet'}
              description={
                skillCount > 0
                  ? 'Hit the Refresh Analysis button above to run the AI engine on your current skills.'
                  : 'Add your technical skills to your profile and AI will instantly match you to the best career paths.'
              }
              action={
                skillCount === 0 ? (
                  <Link href="/dashboard/skills" className="btn-primary inline-flex items-center gap-2">
                    <Cpu className="w-4 h-4" />
                    Add Your Skills
                  </Link>
                ) : (
                  <button onClick={fetchRecommendations} className="btn-primary inline-flex items-center gap-2">
                    <Zap className="w-4 h-4" fill="currentColor" />
                    Run AI Analysis
                  </button>
                )
              }
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
