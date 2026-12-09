import React, { useState } from 'react';
import { CheckCircle2, Shield, UserCheck } from 'lucide-react';
import { apiRequest } from '../api';
import { User } from '../types';

interface ProfileModuleProps {
  user: User;
  onUserUpdated: (user: User) => void;
}

export const ProfileModule: React.FC<ProfileModuleProps> = ({ user, onUserUpdated }) => {
  const [fullName, setFullName] = useState(user.full_name);
  const [department, setDepartment] = useState(user.department);
  const [academicYear, setAcademicYear] = useState(user.academic_year);
  const [currentSemester, setCurrentSemester] = useState(user.current_semester);
  const [skillLevel, setSkillLevel] = useState(user.skill_level);
  const [learningInterests, setLearningInterests] = useState(user.learning_interests.join(', '));
  const [careerInterests, setCareerInterests] = useState(user.career_interests.join(', '));
  const [learningGoals, setLearningGoals] = useState(user.learning_goals);
  const [demoMode, setDemoMode] = useState(user.demo_mode);
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const updated = await apiRequest<User>('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName,
          department,
          academic_year: academicYear,
          current_semester: currentSemester,
          skill_level: skillLevel,
          learning_interests: learningInterests
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          career_interests: careerInterests
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          learning_goals: learningGoals,
          demo_mode: demoMode,
        }),
      });
      onUserUpdated(updated);
      setSavedMsg('Profile preferences saved and applied to AI recommendations.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 flex items-center gap-3">
        <div className="brand-gradient rounded-2xl p-3 text-white">
          <UserCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Student Profile & Personalization
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Customize your academic background, skill level, and career goals to tune AI guidance.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Department</label>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Academic Year</label>
            <input
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Current Semester</label>
            <input
              value={currentSemester}
              onChange={(e) => setCurrentSemester(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Skill Level</label>
            <select
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Learning Interests (comma-separated)
            </label>
            <input
              value={learningInterests}
              onChange={(e) => setLearningInterests(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Career Interests (comma-separated)
          </label>
          <input
            value={careerInterests}
            onChange={(e) => setCareerInterests(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Learning Goals
          </label>
          <textarea
            rows={3}
            value={learningGoals}
            onChange={(e) => setLearningGoals(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 text-xs dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-500" />
            <span>Data Consent Active · Role: <strong className="uppercase">{user.role}</strong></span>
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={demoMode}
              onChange={(e) => setDemoMode(e.target.checked)}
            />
            <span>Show clearly labeled Demo / Simulated practice items</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="brand-gradient rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
          {savedMsg && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> {savedMsg}
            </span>
          )}
        </div>
      </form>
    </div>
  );
};
