/**
 * Report Page — generates a downloadable PDF career analysis report.
 * Uses Celery background tasks when available, falls back to sync.
 */
import { useState, useRef } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { SectionHeader, Spinner } from '../../components/ui';
import { useAuth } from '../../components/AuthContext';
import { reportAPI, getErrorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import {
  FileText, Download, CheckCircle, Clock,
  AlertCircle, Zap, Shield, TrendingUp, Map
} from 'lucide-react';
import clsx from 'clsx';

const REPORT_FEATURES = [
  { icon: Zap,        title: 'Executive Summary',       desc: 'AI-generated overview of your career fit'          },
  { icon: TrendingUp, title: 'Top 3 Career Matches',    desc: 'Match % with salary & growth projections'          },
  { icon: Shield,     title: 'Skill Gap Analysis',      desc: 'Exactly what skills to add for each role'          },
  { icon: Map,        title: 'Learning Roadmap',         desc: 'Step-by-step path to land each career'             },
];

export default function ReportPage() {
  const { user } = useAuth();
  const [opts, setOpts]       = useState({ includeRoadmap: true, includeSkillGap: true });
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState(null);
  const pollRef               = useRef(null);

  const toggle = (key) => setOpts(p => ({ ...p, [key]: !p[key] }));

  /* Poll Celery task status until done */
  const pollStatus = async (taskId) => {
    const poll = async () => {
      try {
        const { data } = await reportAPI.getStatus(taskId);
        setResult(data);
        if (data.status === 'completed') {
          toast.success('Report ready to download!');
          clearInterval(pollRef.current);
        } else if (data.status === 'failed') {
          toast.error('Report generation failed');
          clearInterval(pollRef.current);
        }
      } catch {
        clearInterval(pollRef.current);
      }
    };
    poll();
    pollRef.current = setInterval(poll, 2000);
  };

  const generate = async () => {
    if (!user?.skills?.length) {
      toast.error('Add skills to your profile before generating a report');
      return;
    }
    setLoading(true);
    setResult(null);
    clearInterval(pollRef.current);

    try {
      const { data } = await reportAPI.generate(opts);
      setResult(data);

      if (data.status === 'completed') {
        toast.success('Report generated!');
      } else if (data.status === 'queued' || data.status === 'processing') {
        toast.success('Report queued — will auto-update…');
        pollStatus(data.task_id);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  /* Decode base64 PDF and trigger browser download */
  const downloadPDF = () => {
    const b64 = result?.result?.pdf_base64;
    if (!b64) { toast.error('No PDF data available'); return; }

    try {
      const byteChars = atob(b64);
      const byteArr   = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteArr[i] = byteChars.charCodeAt(i);

      const blob = new Blob([byteArr], { type: 'application/pdf' });
      const url  = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href     = url;
      link.download = result.result?.filename ?? 'career_report.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Downloading PDF…');
    } catch (e) {
      toast.error('Failed to decode PDF');
    }
  };

  const StatusBadge = () => {
    if (!result) return null;
    const cfg = {
      completed:  { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', label: 'Ready' },
      queued:     { icon: Clock,       color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20',     label: 'Queued' },
      processing: { icon: Clock,       color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20',     label: 'Processing' },
      failed:     { icon: AlertCircle, color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/20',         label: 'Failed' },
    }[result.status] ?? { icon: Clock, color: 'text-white/40', bg: 'bg-white/[0.05] border-white/[0.08]', label: result.status };

    const Icon = cfg.icon;
    return (
      <div className={clsx('inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium', cfg.bg, cfg.color)}>
        <Icon className="w-4 h-4" />
        {cfg.label}
      </div>
    );
  };

  return (
    <DashboardLayout title="Career Report">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* ── Report options ─────────────────────────────────────── */}
        <div className="glass-card p-6">
          <SectionHeader
            title="Generate PDF Report"
            description={`AI analysis for ${user?.name ?? 'your profile'}`}
          />

          {/* Options */}
          <div className="space-y-3 mb-6">
            {[
              {
                key:   'includeRoadmap',
                icon:  Map,
                label: 'Include Learning Roadmap',
                desc:  'Numbered steps to acquire each missing skill',
              },
              {
                key:   'includeSkillGap',
                icon:  Shield,
                label: 'Include Skill Gap Analysis',
                desc:  'Side-by-side comparison of your skills vs required',
              },
            ].map(({ key, icon: Icon, label, desc }) => (
              <label
                key={key}
                onClick={() => toggle(key)}
                className="flex items-start gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/[0.07]
                           hover:border-indigo-500/25 cursor-pointer transition-all select-none"
              >
                {/* Checkbox */}
                <div className={clsx(
                  'w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all',
                  opts[key] ? 'bg-indigo-600 border-indigo-600' : 'border-white/20 bg-white/[0.03]'
                )}>
                  {opts[key] && <CheckCircle className="w-3 h-3 text-white" />}
                </div>
                {/* Text */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-indigo-400" />
                    <p className="text-white text-sm font-medium">{label}</p>
                  </div>
                  <p className="text-white/35 text-xs mt-0.5">{desc}</p>
                </div>
              </label>
            ))}
          </div>

          {/* Skill count hint */}
          {user?.skills?.length > 0 ? (
            <p className="text-xs text-white/30 mb-4">
              Report will analyse your <span className="text-indigo-400 font-semibold">{user.skills.length} skills</span> across the top career paths.
            </p>
          ) : (
            <p className="text-xs text-amber-400 mb-4">
              ⚠ No skills found in your profile. <a href="/dashboard/skills" className="underline">Add skills first →</a>
            </p>
          )}

          <button
            onClick={generate}
            disabled={loading || !user?.skills?.length}
            className="btn-primary w-full flex items-center justify-center gap-2 py-3.5"
          >
            {loading
              ? <><Spinner size="sm" /> Generating report…</>
              : <><FileText className="w-4 h-4" /> Generate My Career Report</>
            }
          </button>
        </div>

        {/* ── Result ───────────────────────────────────────────────── */}
        {result && (
          <div className="glass-card p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-white font-semibold mb-1">Report Status</p>
                <p className="text-white/40 text-sm">{result.message}</p>
              </div>
              <StatusBadge />
            </div>

            {(result.status === 'queued' || result.status === 'processing') && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-500/08 border border-amber-500/15">
                <Spinner size="sm" />
                <p className="text-amber-300 text-sm">Celery worker is building your PDF — this page auto-updates…</p>
              </div>
            )}

            {result.status === 'completed' && result.result?.pdf_base64 && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-emerald-500/08 border border-emerald-500/15">
                  <p className="text-emerald-300 text-sm">
                    ✓ PDF ready · {result.result?.filename} · {Math.round((result.result?.size_bytes ?? 0) / 1024)} KB
                  </p>
                </div>
                <button
                  onClick={downloadPDF}
                  className="btn-primary flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download PDF Report
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── What's in the report ─────────────────────────────────── */}
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold text-white mb-4">What's included</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REPORT_FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02]">
                <div className="p-2 rounded-lg bg-indigo-500/10 shrink-0">
                  <Icon className="w-4 h-4 text-indigo-400" />
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{title}</p>
                  <p className="text-white/35 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
