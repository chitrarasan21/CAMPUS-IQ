export type ModuleId =
  | 'dashboard'
  | 'qpa'
  | 'growth_card'
  | 'coe_growth'
  | 'hackathon'
  | 'coins'
  | 'mentor'
  | 'cat'
  | 'mat'
  | 'resources'
  | 'profile'
  | 'admin';

export interface User {
  id: number;
  email: string;
  role: 'student' | 'admin';
  full_name: string;
  department: string;
  academic_year: string;
  current_semester: string;
  skill_level: string;
  learning_interests: string[];
  career_interests: string[];
  learning_goals: string;
  data_consent: boolean;
  demo_mode: boolean;
}

export interface TopicStat {
  track: string;
  topic: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface AnalyticsSummary {
  total_attempts: number;
  overall_accuracy: number;
  mock_count: number;
  avg_mock_score: number;
  study_items_total: number;
  study_items_completed: number;
  study_completion_percent: number;
  by_track: Record<string, { total: number; correct: number; accuracy: number }>;
  weak_topics: TopicStat[];
  strong_topics: TopicStat[];
  unpracticed_tracks: string[];
}

export interface InstitutionalConfigItem {
  id: number;
  module_key?: string;
  item_key: string;
  title: string;
  verification_status: 'verified' | 'needs_verification';
  official_definition: string;
  metadata: Record<string, any>;
  updated_at?: string | null;
}

export interface PracticeQuestion {
  id: number;
  track: 'qpa' | 'cat' | 'mat' | 'coe';
  topic: string;
  difficulty: string;
  question_type: string;
  prompt: string;
  options: string[];
  starter_code?: string;
  is_demo: boolean;
}

export interface StudyPlanItem {
  id: number;
  track: string;
  title: string;
  topic: string;
  scheduled_date: string;
  duration_mins: number;
  status: 'pending' | 'in_progress' | 'completed';
  ai_generated: boolean;
  notes: string;
}

export interface LearningResource {
  id: number;
  title: string;
  resource_type: string;
  topic: string;
  skill_category: string;
  difficulty: string;
  url: string;
  description: string;
  estimated_mins: number;
  is_demo: boolean;
}

export interface HackathonEvent {
  id: number;
  title: string;
  organizer: string;
  mode: string;
  deadline: string;
  theme: string;
  description: string;
  registration_url: string;
  beginner_friendly: boolean;
  is_demo: boolean;
}

export interface HackathonProjectPlan {
  id: number;
  title: string;
  problem_statement: string;
  tech_stack: string[];
  milestones: string[];
  pitch_notes: string;
  ai_generated: boolean;
  created_at: string;
}

export interface ChatCitation {
  title: string;
  module_tag: string;
  source_label: string;
  is_demo: boolean;
  score: number;
}

export interface ChatMessage {
  id?: number;
  context_module: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: ChatCitation[];
  unverified_topics?: string[];
  ai_mode?: string;
  created_at?: string;
}
