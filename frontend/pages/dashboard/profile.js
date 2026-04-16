/**
 * Profile Page — editable user profile with bio, education, links, etc.
 */
import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { SectionHeader, Spinner, ProgressBar } from '../../components/ui';
import { useAuth } from '../../components/AuthContext';
import { userAPI, getErrorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import { Save, User, MapPin, BookOpen, Briefcase, Link as LinkIcon, FileText, Zap } from 'lucide-react';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form,   setForm]   = useState({});
  const [saving, setSaving] = useState(false);
  const [dirty,  setDirty]  = useState(false);

  /* Hydrate form when user loads */
  useEffect(() => {
    if (user) {
      setForm({
        name:             user.name             || '',
        bio:              user.bio              || '',
        location:         user.location         || '',
        education:        user.education        || '',
        experience_years: user.experience_years ?? 0,
        linkedin_url:     user.linkedin_url     || '',
        github_url:       user.github_url       || '',
        interests:        (user.interests || []).join(', '),
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await userAPI.updateProfile({
        name:             form.name.trim(),
        bio:              form.bio.trim() || null,
        location:         form.location.trim() || null,
        education:        form.education.trim() || null,
        experience_years: Number(form.experience_years) || 0,
        linkedin_url:     form.linkedin_url.trim() || null,
        github_url:       form.github_url.trim() || null,
        interests:        form.interests
          ? form.interests.split(',').map(s => s.trim()).filter(Boolean)
          : [],
      });
      await refreshUser();
      setDirty(false);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  /* Profile completeness */
  const completeness = (() => {
    if (!user) return 0;
    const checks = [
      user.name, user.bio, user.location, user.education,
      user.skills?.length > 0, user.interests?.length > 0,
    ];
    return Math.round(checks.filter(Boolean).length / checks.length * 100);
  })();

  const Field = ({ label, name, type = 'text', placeholder, icon: Icon, hint }) => (
    <div>
      <label className="label flex items-center gap-1.5">
        {Icon && <Icon className="w-3.5 h-3.5 text-white/30" />}
        {label}
      </label>
      <input
        type={type}
        name={name}
        value={form[name] ?? ''}
        onChange={handleChange}
        placeholder={placeholder}
        className="input-field"
        min={type === 'number' ? 0 : undefined}
        max={type === 'number' ? 50 : undefined}
      />
      {hint && <p className="text-xs text-white/25 mt-1">{hint}</p>}
    </div>
  );

  if (!user) return null;

  const initials = user.name?.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase() || '?';

  return (
    <DashboardLayout title="My Profile">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Profile completeness */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-white/60">Profile completeness</p>
            <span className="text-sm font-bold text-white font-mono">{completeness}%</span>
          </div>
          <ProgressBar
            value={completeness}
            color={completeness >= 80 ? 'emerald' : completeness >= 50 ? 'indigo' : 'amber'}
          />
          {completeness < 100 && (
            <p className="text-xs text-white/30 mt-2">
              A complete profile improves AI recommendation accuracy.
            </p>
          )}
        </div>

        {/* Avatar + header */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-white/[0.05]">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600/30 border border-indigo-500/30
                            flex items-center justify-center shrink-0">
              <span className="font-display font-bold text-2xl text-indigo-300">{initials}</span>
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-white">{user.name}</h3>
              <p className="text-white/40 text-sm">{user.email}</p>
              <p className="text-white/25 text-xs mt-0.5">
                Member since {user.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'recently'}
              </p>
            </div>
          </div>

          <SectionHeader
            title="Edit Profile"
            description="Updates are reflected in your AI recommendations"
            action={
              <button
                onClick={handleSave}
                disabled={saving || !dirty}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                {saving ? <Spinner size="sm" /> : <Save className="w-4 h-4" />}
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            }
          />

          <div className="space-y-4">
            {/* Row 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Full Name"    name="name"         placeholder="Jane Doe"           icon={User} />
              <Field label="Location"     name="location"     placeholder="San Francisco, CA"  icon={MapPin} />
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Education"          name="education"        placeholder="BSc Computer Science"  icon={BookOpen} />
              <Field label="Years of Experience" name="experience_years" type="number" placeholder="3"      icon={Briefcase} />
            </div>

            {/* Bio */}
            <div>
              <label className="label flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-white/30" />
                Bio
              </label>
              <textarea
                name="bio"
                value={form.bio ?? ''}
                onChange={handleChange}
                placeholder="A short description about your background, goals, or interests…"
                rows={3}
                className="input-field resize-none"
              />
            </div>

            {/* Interests */}
            <div>
              <label className="label flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-white/30" />
                Interests
                <span className="text-white/25 font-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                name="interests"
                value={form.interests ?? ''}
                onChange={handleChange}
                placeholder="e.g. AI, Web Development, Blockchain, Cloud Computing"
                className="input-field"
              />
              <p className="text-xs text-white/25 mt-1">
                Interests help the AI boost recommendations in areas you care about.
              </p>
            </div>

            {/* Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="LinkedIn URL" name="linkedin_url" placeholder="https://linkedin.com/in/…" icon={LinkIcon} />
              <Field label="GitHub URL"   name="github_url"   placeholder="https://github.com/…"      icon={LinkIcon} />
            </div>
          </div>
        </div>

        {/* Danger: account info note */}
        <div className="glass-card p-4">
          <p className="text-xs text-white/25 text-center">
            Email address cannot be changed after registration.
            Password management coming soon.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
