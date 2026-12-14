import React, { useEffect } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Film,
  PlayCircle,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { VideoLesson } from '../types';

interface VideoPlayerModalProps {
  video: VideoLesson | null;
  playlist: VideoLesson[];
  onClose: () => void;
  onSelectVideo: (video: VideoLesson) => void;
  onToggleComplete: (video: VideoLesson) => void;
  onNavigateAction?: (action: string) => void;
}

const difficultyColors: Record<string, string> = {
  Beginner: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  Intermediate: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Advanced: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  video,
  playlist,
  onClose,
  onSelectVideo,
  onToggleComplete,
  onNavigateAction,
}) => {
  useEffect(() => {
    if (!video) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [video, onClose]);

  if (!video) return null;

  const currentIdx = playlist.findIndex((v) => v.id === video.id);
  const prevVideo = currentIdx > 0 ? playlist[currentIdx - 1] : null;
  const nextVideo = currentIdx >= 0 && currentIdx < playlist.length - 1 ? playlist[currentIdx + 1] : null;
  const relatedVideos = playlist.filter((v) => v.id !== video.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
    >
      <div
        className="glass-card flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-violet-500/25 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="rounded-md bg-violet-500/15 px-2 py-0.5 uppercase text-violet-700 dark:text-violet-300">
                {video.lesson_type === 'explanation' ? 'Explanation Video' : 'Preparation Video'}
              </span>
              <span className="truncate text-slate-500 dark:text-slate-400">{video.category}</span>
            </div>
            <h2 className="mt-0.5 truncate text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
              {video.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300/80 p-2 text-slate-600 hover:bg-slate-200/60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Close video player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Content Grid */}
        <div className="grid flex-1 overflow-y-auto lg:grid-cols-12">
          {/* Player + Details Column */}
          <div className="space-y-5 p-5 lg:col-span-8">
            {/* 16:9 YouTube Player or Coming Soon Placeholder */}
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950 dark:border-slate-800">
              {video.embed_url ? (
                <iframe
                  key={video.id}
                  src={video.embed_url}
                  title={video.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#101935] to-violet-950/70 p-6 text-center text-white">
                  <div className="mb-3 rounded-2xl border border-violet-400/30 bg-violet-500/15 p-3.5 text-violet-300">
                    {video.is_official_college ? (
                      <ShieldAlert className="h-8 w-8" />
                    ) : (
                      <Film className="h-8 w-8" />
                    )}
                  </div>
                  <h3 className="text-base font-bold sm:text-lg">
                    {video.is_official_college
                      ? 'Official College Video Will Be Added Soon'
                      : 'Video Will Be Added Soon'}
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">
                    {video.is_official_college
                      ? 'CampusIQ never invents institutional rules or fake video links. An authorized College Administrator will attach the official explanation video in the Admin Console.'
                      : 'This topic slot is ready in the curriculum. An Administrator can attach a verified YouTube educational tutorial anytime.'}
                  </p>
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-3.5 py-1.5 text-[11px] text-slate-300">
                    <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                    You can still review the description, practice resources, and track completion below.
                  </div>
                </div>
              )}
            </div>

            {/* Action Bar: Prev / Mark Completed / Next */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!prevVideo}
                  onClick={() => prevVideo && onSelectVideo(prevVideo)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300/80 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous
                </button>
                <button
                  type="button"
                  disabled={!nextVideo}
                  onClick={() => nextVideo && onSelectVideo(nextVideo)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300/80 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {video.youtube_url && (
                  <a
                    href={video.youtube_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-violet-600 dark:border-slate-700 dark:text-slate-200"
                  >
                    Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onToggleComplete(video)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    video.completed
                      ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'brand-gradient text-white shadow'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {video.completed ? 'Completed (Click to Undo)' : 'Mark as Completed'}
                </button>
              </div>
            </div>

            {/* Metadata + Description */}
            <div className="space-y-3 rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className={`rounded-full border px-2.5 py-0.5 ${difficultyColors[video.difficulty] || difficultyColors.Beginner}`}>
                  {video.difficulty}
                </span>
                {video.duration && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Clock className="h-3 w-3" /> {video.duration}
                  </span>
                )}
                {video.source_label && (
                  <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Source: {video.source_label}
                  </span>
                )}
              </div>

              <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                {video.description}
              </p>

              {/* Practice Resources for this Video */}
              {video.practice_resources && video.practice_resources.length > 0 && (
                <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <BookOpen className="h-3.5 w-3.5 text-violet-500" />
                    Related Practice & Learning Resources
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {video.practice_resources.map((res, i) =>
                      res.url ? (
                        <a
                          key={i}
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                        >
                          <span>{res.type}: {res.title}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            if (res.action && onNavigateAction) {
                              onNavigateAction(res.action);
                              onClose();
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-pink-500/30 bg-pink-500/10 px-3 py-1.5 text-xs font-semibold text-pink-700 hover:bg-pink-500/20 dark:text-pink-300"
                        >
                          <span>{res.type}: {res.title}</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Related Videos in Same Module */}
          <div className="border-t border-slate-200/80 bg-slate-50/70 p-4 lg:col-span-4 lg:border-l lg:border-t-0 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Up Next in This Module ({relatedVideos.length})
              </h3>
              <span className="text-[11px] text-slate-500">
                {currentIdx + 1} / {playlist.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {playlist.map((item, idx) => {
                const isCurrent = item.id === video.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectVideo(item)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      isCurrent
                        ? 'border-violet-500 bg-violet-500/15 shadow-sm'
                        : 'border-slate-200/80 bg-white/70 hover:border-violet-500/40 dark:border-slate-800 dark:bg-slate-900/70'
                    }`}
                  >
                    <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                      {item.thumbnail_url ? (
                        <img
                          src={item.thumbnail_url}
                          alt={item.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-violet-950 text-[10px] font-semibold text-violet-200">
                          {item.is_official_college ? 'College' : 'Soon'}
                        </div>
                      )}
                      {item.completed && (
                        <span className="absolute right-1 top-1 rounded-full bg-emerald-500 p-0.5 text-white">
                          <CheckCircle2 className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-violet-600 dark:text-violet-300">
                        <span>#{idx + 1}</span>
                        <span>·</span>
                        <span className="truncate">{item.category}</span>
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-xs font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                        <span>{item.difficulty}</span>
                        {item.duration && <span>· {item.duration}</span>}
                        {!item.youtube_video_id && (
                          <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-300">
                            <PlayCircle className="h-2.5 w-2.5" /> Coming Soon
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
