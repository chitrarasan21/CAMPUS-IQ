import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Compass,
  GraduationCap,
  Layers,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react';
import { apiRequest, setToken } from '../api';
import { User } from '../types';

interface LandingPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
  onAuthenticated: (user: User) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  darkMode,
  toggleDarkMode,
  onAuthenticated,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [academicYear, setAcademicYear] = useState('2nd Year');
  const [currentSemester, setCurrentSemester] = useState('Semester 4');
  const [skillLevel, setSkillLevel] = useState('Beginner');
  const [learningGoals, setLearningGoals] = useState('');
  const [dataConsent, setDataConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (authMode === 'login') {
        const res = await apiRequest<{ access_token: string; user: User }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setToken(res.access_token);
        onAuthenticated(res.user);
      } else {
        const res = await apiRequest<{ access_token: string; user: User }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            full_name: fullName,
            department,
            academic_year: academicYear,
            current_semester: currentSemester,
            skill_level: skillLevel,
            learning_interests: ['Problem Solving', 'Web Development'],
            career_interests: ['Software Engineering'],
            learning_goals: learningGoals,
            data_consent: dataConsent,
          }),
        });
        setToken(res.access_token);
        onAuthenticated(res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: 'student' | 'admin') => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ access_token: string; user: User }>('/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'Demo authentication unavailable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="navy-mesh min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="brand-gradient flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-lg shadow-violet-600/30">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Campus<span className="brand-gradient-text">IQ</span>
            </span>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Rathinam Technical Campus · AI Campus & Career Companion
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleDarkMode}
          className="glass-card rounded-xl p-2.5 text-slate-700 hover:text-violet-500 dark:text-slate-200"
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="mx-auto grid max-w-7xl items-start gap-10 px-6 pb-16 pt-6 lg:grid-cols-12">
        {/* Left Hero & Value Proposition */}
        <section className="space-y-8 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5 text-pink-500" />
            Rathinam Technical Campus · Student Growth Platform
          </div>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            Understand every campus system.{' '}
            <span className="brand-gradient-text">Accelerate your career growth.</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            CampusIQ helps students at Rathinam Technical Campus turn confusing portal sections—My QPA, Growth Card, COE Growth, CAT & MAT tracks, Hackathons, and Coins—into clear guidance, interactive practice, and AI-assisted study plans grounded strictly in verified institutional documentation.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Layers,
                title: '8 Dedicated Growth Modules',
                desc: 'My QPA, Growth Card, COE Growth, Hackathon Hub, Coins & Rewards, AI Mentor, plus separate CAT & MAT tracks.',
              },
              {
                icon: ShieldCheck,
                title: 'Zero Fabricated Rules',
                desc: 'Never invents coin values, SPR/CRR/CRS formulas, or CAT/MAT patterns—clearly flags items needing official verification.',
              },
              {
                icon: Bot,
                title: 'RAG-Powered AI Mentor',
                desc: 'Retrieves Admin-verified college documents, detects weak topics, solves doubts, and builds tailored study plans.',
              },
              {
                icon: Trophy,
                title: 'Hackathon & Career Readiness',
                desc: 'AI project idea generator, 24-hour milestone scoping, coding practice, mock tests, and curated learning resources.',
              },
            ].map((item) => (
              <div key={item.title} className="glass-card rounded-2xl p-4 space-y-2">
                <item.icon className="h-5 w-5 text-pink-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-emerald-500" /> Never asks for your college portal password
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-violet-400" /> Demo data clearly labeled
            </span>
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="glass-card rounded-3xl p-6 sm:p-8 lg:col-span-5">
          <div className="mb-5 flex rounded-xl bg-slate-200/80 p-1 dark:bg-slate-900/90">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                authMode === 'login'
                  ? 'brand-gradient text-white shadow'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                authMode === 'register'
                  ? 'brand-gradient text-white shadow'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Create Student Account
            </button>
          </div>

          {authMode === 'login' && (
            <div className="mb-5 rounded-xl border border-violet-500/25 bg-violet-500/10 p-3 text-xs">
              <div className="mb-2 font-semibold text-violet-800 dark:text-violet-200">
                Quick Demo Access (Dev Mode):
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('student')}
                  className="rounded-lg bg-white px-2.5 py-1 font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-900 dark:text-slate-200"
                >
                  Enter Demo Student
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('admin')}
                  className="rounded-lg bg-white px-2.5 py-1 font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-900 dark:text-slate-200"
                >
                  Enter Demo Admin
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {authMode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Priya Nair"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@campusiq.edu"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            {authMode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Department
                    </label>
                    <input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Skill Level
                    </label>
                    <select
                      value={skillLevel}
                      onChange={(e) => setSkillLevel(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Academic Year
                    </label>
                    <input
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Semester
                    </label>
                    <input
                      value={currentSemester}
                      onChange={(e) => setCurrentSemester(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Learning Goal
                  </label>
                  <input
                    value={learningGoals}
                    onChange={(e) => setLearningGoals(e.target.value)}
                    placeholder="Prepare for QPA & build a hackathon project"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={dataConsent}
                    onChange={(e) => setDataConsent(e.target.checked)}
                    className="mt-0.5 rounded border-slate-400"
                  />
                  <span>
                    I consent to CampusIQ processing my study profile and practice progress locally to personalize recommendations.
                  </span>
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:opacity-95 disabled:opacity-50"
            >
              <span>{loading ? 'Please wait...' : authMode === 'login' ? 'Enter CampusIQ' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
