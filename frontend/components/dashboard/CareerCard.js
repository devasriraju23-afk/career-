/**
 * CareerCard — displays a single AI-recommended career with match %, 
 * skill gap, and expandable roadmap.
 */
import { useState } from 'react';
import clsx from 'clsx';
import { TrendingUp, DollarSign, ChevronDown, ChevronUp } from 'lucide-react';
import { MatchCircle, MatchTag, MissingTag, ProgressBar } from '../ui';

const RANK_STYLES = [
  { badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',    label: '🥇 Best Match'   },
  { badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30', label: '🥈 Strong Match'  },
  { badge: 'bg-violet-500/20 text-violet-300 border-violet-500/30', label: '🥉 Good Match'    },
];

export default function CareerCard({ career, rank = 0 }) {
  const [expanded, setExpanded] = useState(rank === 0);
  const style = RANK_STYLES[rank] ?? RANK_STYLES[2];
  const matchColor =
    career.match_percentage >= 70 ? 'emerald' :
    career.match_percentage >= 45 ? 'indigo'  : 'amber';

  return (
    <div className={clsx(
      'glass-card overflow-hidden transition-all duration-300',
      rank === 0 && 'border-indigo-500/25 shadow-glow-sm'
    )}>
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="p-5 flex items-start gap-4">
        <MatchCircle percent={career.match_percentage} size={76} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={clsx('text-xs px-2.5 py-1 rounded-lg border font-medium', style.badge)}>
              {style.label}
            </span>
            <span className="text-xs text-white/30 bg-white/[0.04] px-2 py-0.5 rounded-md border border-white/[0.06]">
              {career.category}
            </span>
          </div>

          <h3 className="font-display font-bold text-xl text-white leading-tight">{career.role}</h3>
          <p className="text-sm text-white/50 mt-1 line-clamp-2">{career.description}</p>

          <div className="flex items-center gap-5 mt-3">
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
              <DollarSign className="w-3 h-3" />
              {career.avg_salary}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-indigo-400 font-medium">
              <TrendingUp className="w-3 h-3" />
              {career.growth_rate} growth
            </span>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="p-2 rounded-xl text-white/30 hover:text-white hover:bg-white/[0.06] transition-all shrink-0"
          aria-label={expanded ? 'Collapse' : 'Expand'}
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* ── Expanded body ──────────────────────────────────────────────── */}
      {expanded && (
        <div className="px-5 pb-5 space-y-5 border-t border-white/[0.04] pt-5 animate-fade-in">

          {/* Skill comparison grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-400 mb-2 uppercase tracking-wider">
                ✓ Matching Skills ({career.matching_skills.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {career.matching_skills.length > 0
                  ? career.matching_skills.map(s => <MatchTag key={s} skill={s} />)
                  : <span className="text-xs text-white/20 italic">None yet</span>
                }
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-400 mb-2 uppercase tracking-wider">
                + Skills to Learn ({career.missing_skills.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {career.missing_skills.length > 0
                  ? career.missing_skills.map(s => <MissingTag key={s} skill={s} />)
                  : <span className="text-xs text-emerald-400 font-medium">🎉 You qualify!</span>
                }
              </div>
            </div>
          </div>

          {/* Match progress bar */}
          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-white/40">Overall skill match</span>
              <span className="text-white/70 font-semibold font-mono">{career.match_percentage}%</span>
            </div>
            <ProgressBar value={career.match_percentage} color={matchColor} />
          </div>

          {/* Learning roadmap */}
          {career.roadmap?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-indigo-400 mb-3 uppercase tracking-wider">
                📍 Learning Roadmap
              </p>
              <ol className="relative space-y-3 pl-6 border-l border-white/[0.06]">
                {career.roadmap.map((step, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[1.65rem] top-0.5 w-5 h-5 rounded-full
                                     bg-indigo-600/30 border border-indigo-500/40
                                     text-indigo-300 text-xs flex items-center justify-center font-bold">
                      {i + 1}
                    </span>
                    <p className="text-sm text-white/60 leading-relaxed">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
