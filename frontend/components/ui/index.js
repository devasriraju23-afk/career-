/**
 * Shared UI components used across the dashboard.
 */
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

// ─── Stat card ───────────────────────────────────────────────────────────────
export function StatCard({ icon: Icon, label, value, sub, color = 'indigo' }) {
  const colors = {
    indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    violet: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  };
  return (
    <div className="glass-card-hover p-5">
      <div className="flex items-start justify-between mb-4">
        <div className={clsx('p-2.5 rounded-xl border', colors[color])}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-3xl font-display font-bold text-white mb-1">{value}</p>
      <p className="text-sm font-medium text-white/70">{label}</p>
      {sub && <p className="text-xs text-white/30 mt-1">{sub}</p>}
    </div>
  );
}

// ─── Match percentage circle ──────────────────────────────────────────────────
export function MatchCircle({ percent, size = 80 }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (percent / 100) * circumference;

  const color =
    percent >= 70 ? '#10b981' :
    percent >= 45 ? '#6366f1' :
    percent >= 25 ? '#f59e0b' : '#ef4444';

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={6}
      />
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none" stroke={color} strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference}`}
        style={{ transition: 'stroke-dasharray 1s ease-out', filter: `drop-shadow(0 0 6px ${color})` }}
      />
      <text
        x="50%" y="50%" dominantBaseline="middle" textAnchor="middle"
        fill="white" fontSize={size * 0.22} fontWeight="700"
        style={{ transform: 'rotate(90deg)', transformOrigin: 'center', fontFamily: 'var(--font-display)' }}
        className="rotate-90"
      >
        {percent}%
      </text>
    </svg>
  );
}

// ─── Skill tag ────────────────────────────────────────────────────────────────
export function SkillTag({ skill, onRemove }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium',
        'bg-indigo-500/15 text-indigo-300 border border-indigo-500/20',
        onRemove && 'cursor-pointer group hover:bg-red-500/15 hover:text-red-300 hover:border-red-500/25 transition-colors'
      )}
      onClick={onRemove}
    >
      {skill}
      {onRemove && (
        <span className="text-indigo-400 group-hover:text-red-400 text-base leading-none">×</span>
      )}
    </span>
  );
}

// ─── Missing skill tag ────────────────────────────────────────────────────────
export function MissingTag({ skill }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium
                     bg-amber-500/10 text-amber-300 border border-amber-500/20">
      + {skill}
    </span>
  );
}

// ─── Matching skill tag ───────────────────────────────────────────────────────
export function MatchTag({ skill }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium
                     bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
      ✓ {skill}
    </span>
  );
}

// ─── Loading spinner ──────────────────────────────────────────────────────────
export function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8' };
  return (
    <Loader2 className={clsx('animate-spin text-indigo-400', sizes[size], className)} />
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06]
                      flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-white/20" />
      </div>
      <h3 className="font-display font-semibold text-white/70 mb-2">{title}</h3>
      <p className="text-sm text-white/30 max-w-xs mb-5">{description}</p>
      {action}
    </div>
  );
}

// ─── Progress bar ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, max = 100, color = 'indigo' }) {
  const pct = Math.min((value / max) * 100, 100);
  const colors = {
    indigo:  'from-indigo-600 to-indigo-400',
    emerald: 'from-emerald-600 to-emerald-400',
    amber:   'from-amber-600 to-amber-400',
    red:     'from-red-600 to-red-400',
  };
  return (
    <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
      <div
        className={clsx('h-full rounded-full bg-gradient-to-r transition-all duration-700', colors[color])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────
export function SectionHeader({ title, description, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h2 className="section-title">{title}</h2>
        {description && <p className="text-white/40 text-sm mt-1">{description}</p>}
      </div>
      {action}
    </div>
  );
}
