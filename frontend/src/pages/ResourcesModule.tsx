import React, { useEffect, useState } from 'react';
import { BookMarked, Clock, ExternalLink, Search } from 'lucide-react';
import { apiRequest } from '../api';
import { LearningResource } from '../types';

export const ResourcesModule: React.FC = () => {
  const [items, setItems] = useState<LearningResource[]>([]);
  const [resourceType, setResourceType] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [skillCategory, setSkillCategory] = useState('all');
  const [search, setSearch] = useState('');

  const loadResources = async () => {
    const params = new URLSearchParams();
    if (resourceType !== 'all') params.set('resource_type', resourceType);
    if (difficulty !== 'all') params.set('difficulty', difficulty);
    if (skillCategory !== 'all') params.set('skill_category', skillCategory);
    if (search.trim()) params.set('q', search.trim());
    const data = await apiRequest<LearningResource[]>(`/resources?${params.toString()}`);
    setItems(data);
  };

  useEffect(() => {
    loadResources();
  }, [resourceType, difficulty, skillCategory]);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="brand-gradient rounded-2xl p-3 text-white">
            <BookMarked className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Learning Resources Library
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tutorials, videos, official documentation, coding practice, projects & interview prep.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadResources()}
              placeholder="Search topic or keyword (press Enter)..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Types</option>
            <option value="tutorial">Tutorials</option>
            <option value="video">Video Learning</option>
            <option value="documentation">Documentation</option>
            <option value="coding_practice">Coding Practice</option>
            <option value="course">Courses</option>
            <option value="project">Project-Based</option>
            <option value="interview_prep">Interview Prep</option>
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <select
            value={skillCategory}
            onChange={(e) => setSkillCategory(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Skill Categories</option>
            <option value="Core CS">Core CS</option>
            <option value="Web Development">Web Development</option>
            <option value="Databases">Databases</option>
            <option value="AI Engineering">AI Engineering</option>
            <option value="Career Prep">Career Prep</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((r) => (
          <div key={r.id} className="glass-card flex flex-col justify-between rounded-2xl p-5 space-y-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase">
                <span className="rounded bg-violet-500/15 px-2 py-0.5 text-violet-700 dark:text-violet-300">
                  {r.resource_type.replace('_', ' ')}
                </span>
                <span className="rounded bg-pink-500/15 px-2 py-0.5 text-pink-600 dark:text-pink-300">
                  {r.difficulty}
                </span>
                <span className="rounded bg-slate-200/80 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {r.skill_category}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{r.description}</p>
            </div>
            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5" /> ~{r.estimated_mins} mins
              </span>
              {r.url && (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-pink-500 dark:text-violet-300"
                >
                  Open Resource <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
