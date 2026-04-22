export type Level = 'Foundational' | 'Intermediate' | 'Advanced';

export interface Certification {
  id: string;
  title: string;
  provider: string;
  level: Level;
  duration: string;
  durationHours: number; // Numeric value for filtering
  language: string[];
  link: string;
  accreditation: string; // e.g., "Credly", "Google Cloud", "Microsoft"
  description: string;
  category: string;
  tags: string[];
  isFree: boolean;
  trending?: boolean;
  price?: string;
  logo?: string;
}

export interface FilterState {
  search: string;
  level: Level | 'All';
  provider: string | 'All';
  category: string | 'All';
  durationCategory: 'All' | 'Short' | 'Medium' | 'Long';
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface LearningPathItem {
  certification: Certification;
  order: number;
  reason: string;
}

export interface APIState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export type ProgressStatus = 'none' | 'in-progress' | 'completed';
