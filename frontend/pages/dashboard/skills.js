/**
 * Skills & Analysis Page — manually manage skills, quick-add suggestions,
 * and trigger on-demand skill-gap analysis.
 */
import { useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import CareerCard from '../../components/dashboard/CareerCard';
import { SkillTag, SectionHeader, Spinner, EmptyState } from '../../components/ui';
import { useAuth } from '../../components/AuthContext';
import { userAPI, recommendAPI, getErrorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import { Plus, Zap, Cpu, Search } from 'lucide-react';

/* Popular skills for quick-add */
const SUGGESTED_SKILLS = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js',
  'FastAPI', 'Django', 'SQL', 'MongoDB', 'PostgreSQL', 'Redis',
  'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'scikit-learn',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Terraform',
  'Git', 'Linux', 'REST APIs', 'GraphQL', 'Microservices',
  'Data Analysis', 'Pandas', 'NumPy', 'Statistics',
  'Figma', 'UI/UX Design', 'Swift', 'Kotlin', 'React Native', 'Flutter',
  'Go', 'Rust', 'Java', 'C++', 'Solidity', 'Web3.js',
  'Networking', 'Security', 'Penetration Testing', 'SIEM',
];

export default function SkillsPage() {
  const { user, refreshUser } = useAuth();
  const [input,     setInput]     = useState('');
  const [recs,      setRecs]      = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [adding,    setAdding]    = useState(false);
  const [search,    setSearch]    = useState('');

  const skills = user?.skills || [];

  /* Filter suggestions to exclude already-added skills */
  const suggestions = SUGGESTED_SKILLS.filter(
    s => !skills.some(sk => sk.toLowerCase() === s.toLowerCase()) &&
         s.toLowerCase().includes(search.toLowerCase())
  );

  /* Add a skill (typed or clicked) */
  const addSkill = async (skillOverride) => {
    const s = (skillOverride ?? input).trim();
    if (!s) return;
    if (skills.some(sk => sk.toLowerCase() === s.toLowerCase())) {
      toast.error(`"${s}" is already in your list`);
      return;
    }
    setAdding(true);
    try {
      await userAPI.addSkill(s);
      await refreshUser();
      setInput('');
      toast.success(`Added "${s}"`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  /* Remove a skill */
  const removeSkill = async (skill) => {
    try {
      await userAPI.removeSkill(skill);
      await refreshUser();
      toast.success(`Removed "${skill}"`);
      setRecs([]); // reset analysis on change
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  /* Run AI analysis */
  const runAnalysis = async () => {
    if (!skills.length) { toast.error('Add at least one skill first'); return; }
    setAnalyzing(true);
    try {
      const { data } = await recommendAPI.getFromProfile();
      setRecs(data.recommendations || []);
      toast.success(`Analysis complete — ${data.recommendations.length} careers matched!`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <DashboardLayout title="Skills & Analysis">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* ── Add Skills Panel ────────────────────────────────────── */}
        <div className="glass-card p-6 space-y-5">
          <SectionHeader
            title="Manage Your Skills"
            description="Add technologies and skills you know — be honest for accurate results"
          />

          {/* Manual input */}
          <div>
            <label className="label">Add a skill</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Plus className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  className="input-field pl-11"
                  placeholder="e.g. Python, React, Machine Learning…"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') addSkill(); }}
                  disabled={adding}
                />
              </div>
              <button
                onClick={() => addSkill()}
                disabled={adding || !input.trim()}
                className="btn-primary px-6 flex items-center gap-2"
              >
                {adding ? <Spinner size="sm" /> : <Plus className="w-4 h-4" />}
                Add
              </button>
            </div>
          </div>

          {/* Current skills */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Your skills ({skills.length})</label>
              {skills.length > 0 && (
                <span className="text-xs text-white/30">Click a skill to remove it</span>
              )}
            </div>
            {skills.length > 0 ? (
              <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] min-h-[56px]">
                {skills.map(s => (
                  <SkillTag key={s} skill={s} onRemove={() => removeSkill(s)} />
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-white/[0.02] border border-dashed border-white/[0.1] text-center">
                <p className="text-white/25 text-sm">No skills added yet. Use the input above or quick-add below.</p>
              </div>
            )}
          </div>

          {/* Quick-add suggestions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Quick add</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-white/30" />
                <input
                  className="bg-white/[0.04] border border-white/[0.08] rounded-lg pl-7 pr-3 py-1 text-xs text-white placeholder-white/25 outline-none focus:border-indigo-500/50 w-36"
                  placeholder="Filter skills…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
              {suggestions.slice(0, 40).map(s => (
                <button
                  key={s}
                  onClick={() => addSkill(s)}
                  className="text-xs px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.07]
                             text-white/40 hover:text-white hover:border-indigo-500/35 hover:bg-indigo-500/10
                             transition-all duration-150 whitespace-nowrap"
                >
                  + {s}
                </button>
              ))}
              {suggestions.length === 0 && (
                <p className="text-xs text-white/20 italic">All shown skills already added!</p>
              )}
            </div>
          </div>
        </div>

        {/* ── Analyze Button ───────────────────────────────────────── */}
        <div className="flex flex-col items-center gap-3">
          <button
            onClick={runAnalysis}
            disabled={analyzing || skills.length === 0}
            className="btn-primary flex items-center gap-3 px-10 py-4 text-base shadow-glow hover:shadow-glow-lg"
          >
            {analyzing
              ? <><Spinner size="sm" /> Analyzing your skills with AI…</>
              : <><Zap className="w-5 h-5" fill="currentColor" /> Run Skill Gap Analysis</>
            }
          </button>
          {skills.length === 0 && (
            <p className="text-white/25 text-xs">Add at least one skill to run analysis</p>
          )}
        </div>

        {/* ── Analysis Results ─────────────────────────────────────── */}
        {analyzing && (
          <div className="flex flex-col items-center py-16 gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                <Zap className="w-7 h-7 text-indigo-400 animate-pulse" fill="currentColor" />
              </div>
              <div className="absolute -inset-2 rounded-3xl border border-indigo-500/15 animate-ping" />
            </div>
            <p className="text-white/40 text-sm">Running cosine similarity analysis…</p>
          </div>
        )}

        {!analyzing && recs.length > 0 && (
          <div className="space-y-4 animate-fade-in">
            <SectionHeader
              title="Skill Gap Analysis Results"
              description={`AI matched your ${skills.length} skills against ${recs.length} top career paths`}
            />
            {recs.map((career, i) => (
              <div key={career.role} className="stagger-child">
                <CareerCard career={career} rank={i} />
              </div>
            ))}
          </div>
        )}

        {!analyzing && recs.length === 0 && skills.length > 0 && (
          <div className="text-center py-8">
            <p className="text-white/30 text-sm">
              Click <span className="text-indigo-400 font-medium">Run Skill Gap Analysis</span> above to see your career matches.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
