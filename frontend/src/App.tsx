import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Rocket,
  Search,
  ShieldCheck,
  Sun,
  Target,
  TrendingUp,
  User as UserIcon,
  X,
} from 'lucide-react';
import { apiRequest, getToken, setToken } from './api';
import { ModuleId, User } from './types';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { QpaModule } from './pages/QpaModule';
import { GrowthCardModule } from './pages/GrowthCardModule';
import { CoeGrowthModule } from './pages/CoeGrowthModule';
import { HackathonHubModule } from './pages/HackathonHubModule';
import { CoinsModule } from './pages/CoinsModule';
import { AiMentorModule } from './pages/AiMentorModule';
import { ExamTrackModule } from './pages/ExamTrackModule';
import { ResourcesModule } from './pages/ResourcesModule';
import { ProfileModule } from './pages/ProfileModule';
import { AdminModule } from './pages/AdminModule';
import { AiMentorWidget } from './components/AiMentorWidget';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('campusiq_theme');
    return saved ? saved === 'dark' : true;
  });

  // Global search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('campusiq_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('campusiq_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setBooting(false);
      return;
    }
    apiRequest<User>('/auth/me')
      .then((u) => setUser(u))
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (!searchQuery.trim() || !user) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then(setSearchResults)
        .catch(() => setSearchResults(null));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, user]);

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setActiveModule('dashboard');
  };

  if (booting) {
    return (
      <div className="navy-mesh flex min-h-screen items-center justify-center text-sm text-slate-400">
        Loading CampusIQ...
      </div>
    );
  }

  if (!user) {
    return (
      <LandingPage
        darkMode={darkMode}
        toggleDarkMode={() => setDarkMode((d) => !d)}
        onAuthenticated={(u) => {
          setUser(u);
          setActiveModule(u.role === 'admin' ? 'admin' : 'dashboard');
        }}
      />
    );
  }

  const navItems: { id: ModuleId; label: string; icon: any; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'qpa', label: '01 · My QPA', icon: Layers },
    { id: 'growth_card', label: '02 · Growth Card', icon: TrendingUp },
    { id: 'coe_growth', label: '03 · COE Growth', icon: Cpu },
    { id: 'hackathon', label: '04 · Hackathon Hub', icon: Rocket },
    { id: 'coins', label: '05 · Coins & Rewards', icon: Coins },
    { id: 'mentor', label: '06 · AI Personal Mentor', icon: Bot },
    { id: 'cat', label: '07 · CAT Track', icon: Target },
    { id: 'mat', label: '08 · MAT Track', icon: BookOpen },
    { id: 'resources', label: 'Learning Resources', icon: BookMarked },
    { id: 'profile', label: 'Student Profile', icon: UserIcon },
    ...(user.role === 'admin'
      ? [{ id: 'admin' as ModuleId, label: 'Admin Console', icon: ShieldCheck, adminOnly: true }]
      : []),
  ];

  const selectModule = (id: ModuleId) => {
    setActiveModule(id);
    setMobileOpen(false);
    setSearchQuery('');
    setSearchResults(null);
  };

  return (
    <div className="navy-mesh flex min-h-screen">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur-xl transition-all duration-200 dark:border-violet-500/15 dark:bg-[#080f24]/95 lg:static ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } ${mobileOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200/70 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => selectModule('dashboard')}
            className="flex items-center gap-2.5 overflow-hidden text-left"
          >
            <div className="brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div>
                <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Campus<span className="brand-gradient-text">IQ</span>
                </div>
                <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Rathinam Tech Campus</div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 lg:block"
            aria-label="Collapse sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectModule(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'brand-gradient text-white shadow-md shadow-violet-600/20'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/70 p-3 dark:border-slate-800/80">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200/70 bg-white/75 px-4 py-3 backdrop-blur-xl dark:border-violet-500/15 dark:bg-[#060b19]/80 sm:px-6">
          <div className="flex items-center gap-3 flex-1 max-w-xl relative">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-300 p-2 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules, QPA concepts, CAT/MAT, resources..."
                className="w-full rounded-xl border border-slate-300/80 bg-white/90 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-white"
              />
              {searchResults && (
                <div className="glass-card absolute left-0 right-0 top-11 z-50 max-h-80 overflow-y-auto rounded-2xl p-3 shadow-2xl space-y-2 text-xs">
                  {searchResults.modules?.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">Modules</div>
                      {searchResults.modules.map((m: any) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => selectModule(m.key as ModuleId)}
                          className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-violet-500/15"
                        >
                          <span className="font-bold">{m.title}</span> — <span className="text-slate-500">{m.desc}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.resources?.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">Resources</div>
                      {searchResults.resources.map((r: any) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => selectModule('resources')}
                          className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-violet-500/15"
                        >
                          {r.title} ({r.topic})
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.documents?.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">Knowledge Base</div>
                      {searchResults.documents.map((d: any) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => selectModule('mentor')}
                          className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-violet-500/15"
                        >
                          {d.title}
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.videos?.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">Module Videos</div>
                      {searchResults.videos.map((v: any) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => selectModule(v.module_id as ModuleId)}
                          className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-violet-500/15"
                        >
                          <span className="font-semibold">{v.title}</span>{' '}
                          <span className="text-slate-500">({v.module_id.toUpperCase()} · {v.category})</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!searchResults.modules?.length &&
                    !searchResults.resources?.length &&
                    !searchResults.documents?.length &&
                    !searchResults.videos?.length && (
                      <div className="px-2 py-2 text-slate-500">No matches found.</div>
                    )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="rounded-xl border border-slate-300/80 p-2 text-slate-700 hover:text-violet-500 dark:border-slate-700 dark:text-slate-200"
              aria-label="Toggle light or dark mode"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => selectModule('profile')}
              className="flex items-center gap-2 rounded-xl border border-slate-300/80 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-200"
            >
              <span className="brand-gradient flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white">
                {user.full_name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline">{user.full_name}</span>
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-20 sm:p-6 sm:pb-20">
          {activeModule === 'dashboard' && <DashboardPage onNavigate={selectModule} />}
          {activeModule === 'qpa' && <QpaModule />}
          {activeModule === 'growth_card' && <GrowthCardModule />}
          {activeModule === 'coe_growth' && <CoeGrowthModule />}
          {activeModule === 'hackathon' && <HackathonHubModule />}
          {activeModule === 'coins' && <CoinsModule />}
          {activeModule === 'mentor' && <AiMentorModule />}
          {activeModule === 'cat' && <ExamTrackModule track="cat" />}
          {activeModule === 'mat' && <ExamTrackModule track="mat" />}
          {activeModule === 'resources' && <ResourcesModule />}
          {activeModule === 'profile' && (
            <ProfileModule user={user} onUserUpdated={setUser} />
          )}
          {activeModule === 'admin' && user.role === 'admin' && <AdminModule />}
        </main>
      </div>

      {activeModule !== 'mentor' && (
        <AiMentorWidget
          activeModule={activeModule}
          onOpenFullMentor={() => selectModule('mentor')}
        />
      )}
    </div>
  );
}

export default App;
