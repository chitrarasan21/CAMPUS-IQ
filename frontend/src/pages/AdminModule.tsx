import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Edit3,
  FileUp,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Video,
} from 'lucide-react';
import { apiRequest } from '../api';
import { VerificationBadge } from '../components/VerificationBadge';
import { VideoLesson, VideoModuleKey } from '../types';

const MODULE_OPTIONS: { id: VideoModuleKey; label: string }[] = [
  { id: 'qpa', label: '01 · My QPA' },
  { id: 'growth_card', label: '02 · Growth Card' },
  { id: 'coe_growth', label: '03 · COE Growth' },
  { id: 'hackathon', label: '04 · Hackathon Hub' },
  { id: 'coins', label: '05 · Coins & Rewards' },
  { id: 'mentor', label: '06 · AI Personal Mentor' },
  { id: 'cat', label: '07 · CAT Track' },
  { id: 'mat', label: '08 · MAT Track' },
];

export const AdminModule: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'docs' | 'configs' | 'questions' | 'videos' | 'content'>('docs');
  const [error, setError] = useState('');

  // Upload doc state
  const [docTitle, setDocTitle] = useState('');
  const [docModule, setDocModule] = useState('qpa');
  const [docSource, setDocSource] = useState('Official College Circular');
  const [docContent, setDocContent] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  // Add question state
  const [qTrack, setQTrack] = useState<'qpa' | 'cat' | 'mat' | 'coe'>('cat');
  const [qTopic, setQTopic] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState('Option A, Option B, Option C, Option D');
  const [qAnswer, setQAnswer] = useState('Option A');
  const [qExplain, setQExplain] = useState('');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annModule, setAnnModule] = useState('all');

  // Config editing state
  const [editingCfg, setEditingCfg] = useState<Record<number, { status: string; def: string }>>({});

  // Video management state
  const [videoFilterModule, setVideoFilterModule] = useState<string>('all');
  const [editingVideoId, setEditingVideoId] = useState<number | null>(null);
  const [vModule, setVModule] = useState<VideoModuleKey>('qpa');
  const [vLessonType, setVLessonType] = useState<'explanation' | 'preparation'>('explanation');
  const [vCategory, setVCategory] = useState('');
  const [vTitle, setVTitle] = useState('');
  const [vDescription, setVDescription] = useState('');
  const [vYoutubeUrl, setVYoutubeUrl] = useState('');
  const [vThumbUrl, setVThumbUrl] = useState('');
  const [vDuration, setVDuration] = useState('');
  const [vDifficulty, setVDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [vSourceLabel, setVSourceLabel] = useState('');
  const [vOfficialCollege, setVOfficialCollege] = useState(false);
  const [videoMsg, setVideoMsg] = useState('');

  const load = async () => {
    try {
      const res = await apiRequest('/admin/overview');
      setData(res);
      const map: Record<number, { status: string; def: string }> = {};
      for (const c of res.configs || []) {
        map[c.id] = { status: c.verification_status, def: c.official_definition };
      }
      setEditingCfg(map);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (docFile) {
        const fd = new FormData();
        fd.append('title', docTitle);
        fd.append('module_tag', docModule);
        fd.append('source_label', docSource);
        fd.append('status', 'verified');
        fd.append('file', docFile);
        await apiRequest('/admin/documents/upload', { method: 'POST', body: fd });
      } else {
        await apiRequest('/admin/documents', {
          method: 'POST',
          body: JSON.stringify({
            title: docTitle,
            module_tag: docModule,
            source_label: docSource,
            content: docContent,
            status: 'verified',
            is_demo: false,
          }),
        });
      }
      setDocTitle('');
      setDocContent('');
      setDocFile(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDocStatus = async (id: number, status: string) => {
    await apiRequest(`/admin/documents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, is_demo: false }),
    });
    await load();
  };

  const handleDeleteDoc = async (id: number) => {
    await apiRequest(`/admin/documents/${id}`, { method: 'DELETE' });
    await load();
  };

  const handleSaveConfig = async (cfgId: number) => {
    const draft = editingCfg[cfgId];
    if (!draft) return;
    await apiRequest(`/admin/configs/${cfgId}`, {
      method: 'PUT',
      body: JSON.stringify({
        verification_status: draft.status,
        official_definition: draft.def,
      }),
    });
    await load();
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = qOptions.split(',').map((s) => s.trim()).filter(Boolean);
    await apiRequest('/admin/questions', {
      method: 'POST',
      body: JSON.stringify({
        track: qTrack,
        topic: qTopic,
        difficulty: 'intermediate',
        question_type: 'mcq',
        prompt: qPrompt,
        options: opts,
        correct_answer: qAnswer.trim(),
        explanation: qExplain,
        is_demo: false,
      }),
    });
    setQTopic('');
    setQPrompt('');
    setQExplain('');
    await load();
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/announcements', {
      method: 'POST',
      body: JSON.stringify({
        title: annTitle,
        body: annBody,
        target_module: annModule,
        priority: 'important',
      }),
    });
    setAnnTitle('');
    setAnnBody('');
    await load();
  };

  const resetVideoForm = () => {
    setEditingVideoId(null);
    setVCategory('');
    setVTitle('');
    setVDescription('');
    setVYoutubeUrl('');
    setVThumbUrl('');
    setVDuration('');
    setVDifficulty('Beginner');
    setVSourceLabel('');
    setVOfficialCollege(false);
  };

  const startEditVideo = (v: VideoLesson) => {
    setEditingVideoId(v.id);
    setVModule(v.module_id);
    setVLessonType(v.lesson_type);
    setVCategory(v.category);
    setVTitle(v.title);
    setVDescription(v.description);
    setVYoutubeUrl(v.youtube_url || v.youtube_video_id || '');
    setVThumbUrl(v.thumbnail_url || '');
    setVDuration(v.duration || '');
    setVDifficulty(v.difficulty);
    setVSourceLabel(v.source_label || '');
    setVOfficialCollege(Boolean(v.is_official_college));
    setVideoMsg('');
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setVideoMsg('');
    const payload = {
      module_id: vModule,
      lesson_type: vLessonType,
      category: vCategory,
      title: vTitle,
      description: vDescription,
      youtube_url: vYoutubeUrl,
      thumbnail_url: vThumbUrl,
      duration: vDuration,
      difficulty: vDifficulty,
      source_label: vSourceLabel,
      is_official_college: vOfficialCollege,
    };
    try {
      if (editingVideoId) {
        await apiRequest(`/admin/videos/${editingVideoId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setVideoMsg('Video updated successfully.');
      } else {
        await apiRequest('/admin/videos', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setVideoMsg('New video added to module library.');
      }
      resetVideoForm();
      await load();
    } catch (err: any) {
      setVideoMsg(err.message || 'Could not save video.');
    }
  };

  const handleDeleteVideo = async (id: number) => {
    await apiRequest(`/admin/videos/${id}`, { method: 'DELETE' });
    if (editingVideoId === id) resetVideoForm();
    await load();
  };

  if (error) {
    return (
      <div className="glass-card rounded-2xl p-6 text-sm text-rose-500">
        {error}
      </div>
    );
  }

  if (!data) {
    return <div className="glass-card rounded-2xl p-6 text-sm text-slate-500">Loading Admin controls...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Administrator Knowledge & Policy Console
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Approve RAG documents, publish verified QPA/Growth Card/Coins/CAT/MAT definitions & manage announcements.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
            {[
              { id: 'docs', label: `Knowledge Base (${data.documents.length})` },
              { id: 'configs', label: `Institutional Rules (${data.configs.length})` },
              { id: 'questions', label: `Practice Bank (${data.questions.length})` },
              { id: 'videos', label: `Video Library (${(data.videos || []).length})` },
              { id: 'content', label: `Announcements (${data.announcements.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === t.id ? 'brand-gradient text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'docs' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleUploadDoc} className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <FileUp className="h-4 w-4 text-violet-500" /> Upload Official Document to RAG
            </div>
            <input
              required
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Document Title (e.g., Official QPA Handbook 2026)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={docModule}
                onChange={(e) => setDocModule(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="qpa">My QPA</option>
                <option value="growth_card">Growth Card</option>
                <option value="coe_growth">COE Growth</option>
                <option value="coins">Coins & Rewards</option>
                <option value="cat">CAT Track</option>
                <option value="mat">MAT Track</option>
                <option value="hackathon">Hackathon Hub</option>
                <option value="general">General</option>
              </select>
              <input
                value={docSource}
                onChange={(e) => setDocSource(e.target.value)}
                placeholder="Source Label"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="text-[11px] text-slate-500">
              Upload a PDF/TXT/MD file OR paste official policy text below:
            </div>
            <input
              type="file"
              accept=".pdf,.txt,.md"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-500"
            />
            <textarea
              rows={5}
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              placeholder="Paste official institutional text here if not uploading a file..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              className="brand-gradient w-full rounded-xl py-2.5 text-xs font-semibold text-white"
            >
              Index & Verify Document
            </button>
          </form>

          <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Knowledge Base Approval & Source Management
            </h2>
            <div className="space-y-3">
              {data.documents.map((d: any) => (
                <div key={d.id} className="rounded-xl border border-slate-200/80 p-3.5 text-xs space-y-2 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{d.title}</span>
                      <span className="ml-2 rounded bg-violet-500/15 px-2 py-0.5 text-[10px] uppercase text-violet-700 dark:text-violet-300">
                        {d.module_tag}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <VerificationBadge
                        status={d.is_demo ? 'demo' : d.status === 'verified' ? 'verified' : 'needs_verification'}
                        label={d.is_demo ? 'Demo Guide' : d.status}
                      />
                      <button
                        type="button"
                        onClick={() => handleDocStatus(d.id, d.status === 'verified' ? 'pending' : 'verified')}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] dark:border-slate-700"
                      >
                        {d.status === 'verified' ? 'Set Pending' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(d.id)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">{d.source_label} · {d.content_preview}...</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'configs' && (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Settings className="h-4 w-4 text-pink-500" /> Verify Institutional Definitions & Rules
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {data.configs.map((c: any) => {
              const draft = editingCfg[c.id] || { status: c.verification_status, def: c.official_definition };
              return (
                <div key={c.id} className="rounded-xl border border-slate-200/80 p-4 space-y-2.5 text-xs dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      [{c.module_key.toUpperCase()}] {c.title}
                    </span>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setEditingCfg((prev) => ({
                          ...prev,
                          [c.id]: { ...draft, status: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="needs_verification">Needs Verification</option>
                      <option value="verified">Verified Official</option>
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    value={draft.def}
                    onChange={(e) =>
                      setEditingCfg((prev) => ({
                        ...prev,
                        [c.id]: { ...draft, def: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveConfig(c.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Save Config
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'questions' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddQuestion} className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Add Official Practice Question</h2>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={qTrack}
                onChange={(e) => setQTrack(e.target.value as any)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="qpa">QPA Track</option>
                <option value="cat">CAT Track</option>
                <option value="mat">MAT Track</option>
                <option value="coe">COE Growth</option>
              </select>
              <input
                required
                value={qTopic}
                onChange={(e) => setQTopic(e.target.value)}
                placeholder="Topic"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <textarea
              required
              rows={3}
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Question prompt..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              required
              value={qOptions}
              onChange={(e) => setQOptions(e.target.value)}
              placeholder="Comma-separated options"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              required
              value={qAnswer}
              onChange={(e) => setQAnswer(e.target.value)}
              placeholder="Exact correct option text"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              value={qExplain}
              onChange={(e) => setQExplain(e.target.value)}
              placeholder="Explanation"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button type="submit" className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add Question
            </button>
          </form>

          <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-2.5 max-h-[520px] overflow-y-auto">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Existing Questions</h2>
            {data.questions.map((q: any) => (
              <div key={q.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/70 p-3 text-xs dark:border-slate-800">
                <div>
                  <span className="font-bold uppercase text-violet-500">{q.track}</span> · <span className="font-semibold">{q.topic}</span>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{q.prompt}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/questions/${q.id}`, { method: 'DELETE' });
                    await load();
                  }}
                  className="text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'videos' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveVideo} className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Video className="h-4 w-4 text-violet-500" />
                {editingVideoId ? 'Edit Video Lesson' : 'Add Module Video'}
              </div>
              {editingVideoId && (
                <button
                  type="button"
                  onClick={resetVideoForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={vModule}
                onChange={(e) => setVModule(e.target.value as VideoModuleKey)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {MODULE_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                value={vLessonType}
                onChange={(e) => setVLessonType(e.target.value as any)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="explanation">Explanation Video</option>
                <option value="preparation">Preparation Video</option>
              </select>
            </div>

            <input
              required
              value={vCategory}
              onChange={(e) => setVCategory(e.target.value)}
              placeholder="Category (e.g., Quantitative Aptitude, Understanding QPA...)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />

            <input
              required
              value={vTitle}
              onChange={(e) => setVTitle(e.target.value)}
              placeholder="Video Title"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />

            <textarea
              required
              rows={3}
              value={vDescription}
              onChange={(e) => setVDescription(e.target.value)}
              placeholder="Short educational description..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />

            <input
              value={vYoutubeUrl}
              onChange={(e) => setVYoutubeUrl(e.target.value)}
              placeholder="YouTube URL or 11-char ID (leave blank for Coming Soon)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />

            <div className="grid grid-cols-3 gap-2">
              <select
                value={vDifficulty}
                onChange={(e) => setVDifficulty(e.target.value as any)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input
                value={vDuration}
                onChange={(e) => setVDuration(e.target.value)}
                placeholder="Duration (e.g. 12:30)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                value={vSourceLabel}
                onChange={(e) => setVSourceLabel(e.target.value)}
                placeholder="Source label"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <input
              value={vThumbUrl}
              onChange={(e) => setVThumbUrl(e.target.value)}
              placeholder="Optional custom thumbnail URL (auto-uses YouTube thumbnail)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={vOfficialCollege}
                onChange={(e) => setVOfficialCollege(e.target.checked)}
              />
              Mark as Official College Explanation Slot
            </label>

            {videoMsg && (
              <div className="rounded-xl bg-violet-500/15 px-3 py-2 text-xs font-medium text-violet-700 dark:text-violet-300">
                {videoMsg}
              </div>
            )}

            <button
              type="submit"
              className="brand-gradient inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingVideoId ? 'Update Video Details' : 'Add Video to Module'}
            </button>
          </form>

          <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Module Video Library
              </h2>
              <select
                value={videoFilterModule}
                onChange={(e) => setVideoFilterModule(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="all">All 8 Modules ({(data.videos || []).length})</option>
                {MODULE_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
              {(data.videos || [])
                .filter((v: VideoLesson) => videoFilterModule === 'all' || v.module_id === videoFilterModule)
                .map((v: VideoLesson) => (
                  <div
                    key={v.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-700 dark:text-violet-300">
                          {v.module_id}
                        </span>
                        <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold dark:bg-slate-800">
                          {v.category}
                        </span>
                        <span className="text-[10px] text-slate-500">{v.difficulty}</span>
                        {v.youtube_video_id ? (
                          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            YouTube: {v.youtube_video_id}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                            Placeholder (No URL)
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white">{v.title}</div>
                      <p className="line-clamp-1 text-[11px] text-slate-500">{v.description}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditVideo(v)}
                        className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:border-violet-500 hover:text-violet-600 dark:border-slate-700 dark:text-slate-300"
                        aria-label={`Edit ${v.title}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVideo(v.id)}
                        className="rounded-lg border border-slate-300 p-1.5 text-slate-400 hover:border-rose-500 hover:text-rose-500 dark:border-slate-700"
                        aria-label={`Delete ${v.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'content' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddAnnouncement} className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4 text-amber-500" /> Publish Student Announcement
            </div>
            <input
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement Title"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <select
              value={annModule}
              onChange={(e) => setAnnModule(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">All Modules</option>
              <option value="qpa">My QPA</option>
              <option value="growth_card">Growth Card</option>
              <option value="coe_growth">COE Growth</option>
              <option value="hackathon">Hackathon Hub</option>
              <option value="coins">Coins & Rewards</option>
              <option value="cat">CAT Track</option>
              <option value="mat">MAT Track</option>
            </select>
            <textarea
              required
              rows={4}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Announcement details..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button type="submit" className="brand-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white">
              Publish Announcement
            </button>
          </form>

          <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Active Announcements</h2>
            {data.announcements.map((a: any) => (
              <div key={a.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/70 p-3 text-xs dark:border-slate-800">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{a.title}</div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{a.body}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/announcements/${a.id}`, { method: 'DELETE' });
                    await load();
                  }}
                  className="text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
