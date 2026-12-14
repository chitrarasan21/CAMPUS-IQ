import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Cloud,
  ExternalLink,
  Film,
  Filter,
  HardDrive,
  History,
  Play,
  PlayCircle,
  Search,
  ShieldAlert,
  Sparkles,
  Video,
} from 'lucide-react';
import { apiRequest } from '../api';
import {
  ModuleVideoResponse,
  VideoLesson,
  VideoModuleKey,
  VideoPracticeResource,
} from '../types';
import { VideoPlayerModal } from './VideoPlayerModal';

interface ModuleVideoCentreProps {
  moduleId: VideoModuleKey;
  moduleTitle: string;
  onNavigateAction?: (action: string) => void;
}

const difficultyStyle: Record<string, string> = {
  Beginner: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Intermediate: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Advanced: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
};

const LOCAL_STORAGE_KEY = 'campusiq_video_progress_local_v1';

type LocalProgressMap = Record<number, { completed: boolean; last_watched_at: string }>;

function readLocalProgress(): LocalProgressMap {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalProgress(videoId: number, completed: boolean) {
  try {
    const existing = readLocalProgress();
    existing[videoId] = { completed, last_watched_at: new Date().toISOString() };
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage quota failures
  }
}

export const ModuleVideoCentre: React.FC<ModuleVideoCentreProps> = ({
  moduleId,
  moduleTitle,
  onNavigateAction,
}) => {
  const [data, setData] = useState<ModuleVideoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncMode, setSyncMode] = useState<'account' | 'local_fallback'>('account');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [lessonTypeFilter, setLessonTypeFilter] = useState<'all' | 'explanation' | 'preparation'>('all');

  // Active player modal
  const [activeVideo, setActiveVideo] = useState<VideoLesson | null>(null);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<number, boolean>>({});

  const loadVideos = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<ModuleVideoResponse>(`/videos/module/${moduleId}`);
      setData(res);
      setSyncMode('account');
    } catch (err: any) {
      setError(err.message || 'Unable to load module video learning centre.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedCategory('all');
    setSelectedDifficulty('all');
    setLessonTypeFilter('all');
    setSearchQuery('');
    setActiveVideo(null);
    loadVideos();
  }, [moduleId]);

  const filteredVideos = useMemo(() => {
    if (!data) return [];
    const term = searchQuery.trim().toLowerCase();
    return data.videos.filter((v) => {
      if (selectedCategory !== 'all' && v.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'all' && v.difficulty !== selectedDifficulty) return false;
      if (lessonTypeFilter !== 'all' && v.lesson_type !== lessonTypeFilter) return false;
      if (
        term &&
        !v.title.toLowerCase().includes(term) &&
        !v.description.toLowerCase().includes(term) &&
        !v.category.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [data, selectedCategory, selectedDifficulty, lessonTypeFilter, searchQuery]);

  // Aggregate unique practice resources for this module
  const moduleResources = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const items: (VideoPracticeResource & { category: string })[] = [];
    for (const v of data.videos) {
      for (const r of v.practice_resources || []) {
        const key = `${r.title}::${r.url || r.action || ''}`;
        if (!seen.has(key)) {
          seen.add(key);
          items.push({ ...r, category: v.category });
        }
      }
    }
    return items;
  }, [data]);

  const recordVideoInteraction = async (
    video: VideoLesson,
    opts: { completed?: boolean; watched?: boolean }
  ) => {
    writeLocalProgress(video.id, opts.completed ?? video.completed);
    try {
      const res = await apiRequest<{
        video: VideoLesson;
        module_progress: ModuleVideoResponse['progress'];
        recently_watched: VideoLesson[];
        continue_learning: VideoLesson | null;
      }>(`/videos/${video.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({
          completed: opts.completed,
          watched: opts.watched ?? true,
        }),
      });
      setSyncMode('account');
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          videos: prev.videos.map((item) => (item.id === video.id ? res.video : item)),
          progress: res.module_progress,
          recently_watched: res.recently_watched,
          continue_learning: res.continue_learning,
        };
      });
      setActiveVideo((curr) => (curr && curr.id === video.id ? res.video : curr));
    } catch {
      // Fallback to clearly-labeled local progress persistence without breaking the UI
      setSyncMode('local_fallback');
      const nextCompleted = opts.completed ?? video.completed;
      setData((prev) => {
        if (!prev) return prev;
        const updatedVideos = prev.videos.map((item) =>
          item.id === video.id
            ? {
                ...item,
                completed: nextCompleted,
                is_watched: true,
                last_watched_at: new Date().toISOString(),
              }
            : item
        );
        const completedCount = updatedVideos.filter((v) => v.completed).length;
        return {
          ...prev,
          videos: updatedVideos,
          progress: {
            ...prev.progress,
            completed_videos: completedCount,
            completion_percent:
              updatedVideos.length > 0
                ? Math.round((completedCount / updatedVideos.length) * 1000) / 10
                : 0,
          },
        };
      });
    }
  };

  const handleOpenVideo = (video: VideoLesson) => {
    setActiveVideo(video);
    recordVideoInteraction(video, { watched: true });
  };

  const handleToggleComplete = (video: VideoLesson) => {
    recordVideoInteraction(video, { completed: !video.completed, watched: true });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="glass-card h-32 animate-pulse rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-card h-64 animate-pulse rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-xs text-rose-500">
        {error || 'Could not load videos.'}
      </div>
    );
  }

  const { progress, continue_learning, recently_watched, categories } = data;
  const explanationCount = data.videos.filter((v) => v.lesson_type === 'explanation').length;
  const preparationCount = data.videos.filter((v) => v.lesson_type === 'preparation').length;

  return (
    <div className="space-y-6">
      {/* Module Progress + Continue Learning Header */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="brand-gradient rounded-xl p-2 text-white">
                <Video className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {moduleTitle} · Video Learning Centre
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {explanationCount} Explanation lessons · {preparationCount} Preparation tutorials · {categories.length} Categories
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                syncMode === 'account'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              }`}
            >
              {syncMode === 'account' ? (
                <>
                  <Cloud className="h-3 w-3" /> Account Synced Progress
                </>
              ) : (
                <>
                  <HardDrive className="h-3 w-3" /> Saved Locally (Pending Sync)
                </>
              )}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {progress.completed_videos} of {progress.total_videos} lessons completed
                <span className="ml-2 text-[11px] font-normal text-slate-500">
                  ({progress.available_videos} playable YouTube videos, {progress.total_videos - progress.available_videos} awaiting upload)
                </span>
              </span>
              <span className="font-mono font-bold text-violet-600 dark:text-violet-300">
                {progress.completion_percent}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="brand-gradient h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, progress.completion_percent)}%` }}
              />
            </div>
          </div>

          {/* Recently Watched Strip */}
          {recently_watched.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <History className="h-3.5 w-3.5 text-violet-500" /> Recently Watched
              </div>
              <div className="flex flex-wrap gap-2">
                {recently_watched.slice(0, 3).map((rv) => (
                  <button
                    key={rv.id}
                    type="button"
                    onClick={() => handleOpenVideo(rv)}
                    className="inline-flex max-w-[230px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/70 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-violet-500/50 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200"
                  >
                    {rv.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <PlayCircle className="h-3.5 w-3.5 shrink-0 text-violet-500" />
                    )}
                    <span className="truncate">{rv.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Continue Learning Card */}
        <div className="glass-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-500">
                <Sparkles className="h-3.5 w-3.5" /> Continue Learning
              </span>
              {continue_learning && (
                <span className="rounded bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                  {continue_learning.difficulty}
                </span>
              )}
            </div>
            {continue_learning ? (
              <>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {continue_learning.title}
                </h3>
                <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {continue_learning.description}
                </p>
                <div className="text-[11px] text-slate-500">
                  Category: <span className="font-semibold">{continue_learning.category}</span>
                </div>
              </>
            ) : (
              <p className="text-xs text-emerald-600 dark:text-emerald-300">
                All lessons in {moduleTitle} are completed! Review any lesson or drill Practice Resources below.
              </p>
            )}
          </div>

          {continue_learning && (
            <button
              type="button"
              onClick={() => handleOpenVideo(continue_learning)}
              className="brand-gradient mt-4 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow"
            >
              <Play className="h-3.5 w-3.5" />
              {continue_learning.is_watched ? 'Resume Lesson' : 'Start Next Lesson'}
            </button>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${moduleTitle} videos...`}
              className="w-full rounded-xl border border-slate-300/80 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div className="flex items-center gap-1.5 lg:col-span-3">
            <Filter className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              aria-label="Filter by difficulty"
              className="w-full rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1 lg:col-span-3 dark:bg-slate-900">
            {[
              { id: 'all', label: 'All' },
              { id: 'explanation', label: 'Explanation' },
              { id: 'preparation', label: 'Preparation' },
            ].map((lt) => (
              <button
                key={lt.id}
                type="button"
                onClick={() => setLessonTypeFilter(lt.id as any)}
                className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                  lessonTypeFilter === lt.id
                    ? 'brand-gradient text-white shadow'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-violet-600 text-white'
                : 'border border-slate-300/80 text-slate-600 hover:border-violet-400 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-violet-600 text-white'
                  : 'border border-slate-300/80 text-slate-600 hover:border-violet-400 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Video Cards Grid */}
      {filteredVideos.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-2">
          <Film className="mx-auto h-8 w-8 text-slate-400" />
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            No matching videos found
          </div>
          <p className="text-xs text-slate-500">
            Try clearing your search query or switching the category/difficulty filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredVideos.map((v) => {
            const hasPlayableThumb = Boolean(v.thumbnail_url) && !brokenThumbs[v.id];
            return (
              <div
                key={v.id}
                className="glass-card group flex flex-col justify-between overflow-hidden rounded-2xl transition hover:border-violet-500/40"
              >
                <div>
                  {/* Thumbnail Area */}
                  <button
                    type="button"
                    onClick={() => handleOpenVideo(v)}
                    className="relative block aspect-video w-full overflow-hidden bg-slate-900 text-left"
                  >
                    {hasPlayableThumb ? (
                      <img
                        src={v.thumbnail_url}
                        alt={v.title}
                        onError={() => setBrokenThumbs((prev) => ({ ...prev, [v.id]: true }))}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#131d3b] to-violet-950/80 p-4 text-center text-white">
                        {v.is_official_college ? (
                          <ShieldAlert className="mb-1.5 h-6 w-6 text-amber-300" />
                        ) : (
                          <Film className="mb-1.5 h-6 w-6 text-violet-300" />
                        )}
                        <span className="text-xs font-bold">
                          {v.is_official_college ? 'Official College Video Pending' : 'Video Will Be Added Soon'}
                        </span>
                        <span className="mt-0.5 text-[10px] text-slate-300">
                          Click to view notes & practice resources
                        </span>
                      </div>
                    )}

                    {/* Top Badges */}
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                      <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold uppercase text-white backdrop-blur">
                        {v.lesson_type}
                      </span>
                      {v.completed && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </span>
                      )}
                    </div>

                    {/* Duration Pill (only when available) */}
                    {v.duration && (
                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Clock className="h-2.5 w-2.5" /> {v.duration}
                      </span>
                    )}

                    {/* Play Hover Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/0 transition group-hover:bg-slate-950/30">
                      <div className="scale-90 rounded-full bg-white/90 p-2.5 text-violet-700 opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100">
                        <Play className="h-4 w-4 fill-current" />
                      </div>
                    </div>
                  </button>

                  {/* Card Body */}
                  <div className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="max-w-[68%] truncate rounded-md bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                        {v.category}
                      </span>
                      <div className="flex items-center gap-1">
                        {v.is_official_college && v.youtube_video_id && (
                          <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                            Example
                          </span>
                        )}
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            difficultyStyle[v.difficulty] || difficultyStyle.Beginner
                          }`}
                        >
                          {v.difficulty}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenVideo(v)}
                      className="block text-left text-sm font-bold text-slate-900 hover:text-violet-600 dark:text-white dark:hover:text-violet-300"
                    >
                      {v.title}
                    </button>

                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {v.description}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="flex items-center justify-between border-t border-slate-200/70 px-4 py-3 text-xs dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleOpenVideo(v)}
                    className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-pink-500 dark:text-violet-300"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    {v.youtube_video_id ? 'Watch Video' : 'Open Lesson'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleComplete(v)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      v.completed
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border border-slate-300/80 text-slate-600 hover:border-violet-500 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {v.completed ? 'Done' : 'Mark Done'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Module Practice Resources Section */}
      {moduleResources.length > 0 && (
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-violet-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {moduleTitle} · Practice Resources, Notes & Exercises
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">
              Tailored specifically to {moduleTitle}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {moduleResources.map((res, idx) =>
              res.url ? (
                <a
                  key={idx}
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/60 p-3 text-xs transition hover:border-violet-500/40 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-violet-600 dark:text-violet-300">
                      {res.type} · {res.category}
                    </div>
                    <div className="truncate font-semibold text-slate-900 dark:text-white">
                      {res.title}
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-violet-500" />
                </a>
              ) : (
                <button
                  key={idx}
                  type="button"
                  onClick={() => res.action && onNavigateAction?.(res.action)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/60 p-3 text-left text-xs transition hover:border-pink-500/40 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-pink-600 dark:text-pink-300">
                      {res.type} · {res.category}
                    </div>
                    <div className="truncate font-semibold text-slate-900 dark:text-white">
                      {res.title}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-pink-500" />
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      <VideoPlayerModal
        video={activeVideo}
        playlist={data.videos}
        onClose={() => setActiveVideo(null)}
        onSelectVideo={handleOpenVideo}
        onToggleComplete={handleToggleComplete}
        onNavigateAction={onNavigateAction}
      />
    </div>
  );
};
