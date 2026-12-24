import type { DataProvenance } from './astronomy';

export interface ApodResponse {
  title: string;
  explanation: string;
  date: string;
  url: string;
  hdurl?: string;
  media_type: 'image' | 'video';
  copyright?: string;
  provenance: DataProvenance;
  source: string;
  fetched_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'offline-knowledge';
  contextLabel?: string;
}

export interface BackendHealth {
  status: 'ok' | 'offline';
  service?: string;
  geminiConfigured?: boolean;
  nasaConfigured?: boolean;
  databaseConnected?: boolean;
  timestamp?: string;
}
