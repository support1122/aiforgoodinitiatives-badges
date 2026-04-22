/**
 * API client service for AI Certification Directory backend
 */

import { Certification } from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';

export interface CertificationResponse {
  data: Certification[];
  total: number;
  page: number;
  totalPages: number;
}

export interface GetCertificationsParams {
  page?: number;
  limit?: number;
  search?: string;
  level?: string;
  provider?: string;
  category?: string;
  isFree?: boolean;
  sort?: string;
}

// Generic fetch wrapper with error handling
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.text().catch(() => response.statusText);
    throw new Error(`API error ${response.status}: ${error}`);
  }

  return response.json() as Promise<T>;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '' && v !== 'All')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return qs ? `?${qs}` : '';
}

export const api = {
  certifications: {
    async getAll(params: GetCertificationsParams = {}): Promise<CertificationResponse> {
      const query = buildQuery(params as Record<string, string | number | boolean | undefined>);
      return apiFetch<CertificationResponse>(`/certifications${query}`);
    },

    async getById(id: string): Promise<Certification> {
      return apiFetch<Certification>(`/certifications/${id}`);
    },

    async getProviders(): Promise<{ _id: string; count: number }[]> {
      return apiFetch<{ _id: string; count: number }[]>('/certifications/providers');
    },

    async getCategories(): Promise<{ _id: string; count: number }[]> {
      return apiFetch<{ _id: string; count: number }[]>('/certifications/categories');
    },

    async getTrending(): Promise<Certification[]> {
      return apiFetch<Certification[]>('/certifications/trending');
    },

    async semanticSearch(query: string): Promise<Certification[]> {
      const qs = buildQuery({ q: query });
      return apiFetch<Certification[]>(`/certifications/search/semantic${qs}`);
    },

    async trackEnroll(id: string): Promise<void> {
      await apiFetch<void>(`/certifications/${id}/enroll`, { method: 'POST' });
    },
  },

  ai: {
    async getLearningPath(
      goal: string,
      level: string,
      timeAvailable: string
    ): Promise<{ path: any[]; explanation: string }> {
      const res = await apiFetch<{ success: boolean; data: any }>('/ai/learning-path', {
        method: 'POST',
        body: JSON.stringify({ goal, currentLevel: level.toLowerCase(), timeAvailable }),
      });
      const d = (res as any).data ?? res;
      return { path: d.path || [], explanation: d.summary || d.explanation || '' };
    },

    async getRecommendations(interests: string[], level: string): Promise<any[]> {
      return apiFetch<any[]>('/ai/recommendations', {
        method: 'POST',
        body: JSON.stringify({ interests, level }),
      });
    },

    async chat(
      message: string,
      history: Array<{ role: string; content: string }>
    ): Promise<string> {
      const result = await apiFetch<any>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message, history }),
      });
      if (typeof result === 'string') return result;
      // Backend returns { success, data: { role, content } }
      if (result?.data?.content) return result.data.content;
      if (result?.reply) return result.reply;
      return JSON.stringify(result);
    },
  },

  users: {
    async getMe(token: string): Promise<any> {
      return apiFetch<any>('/users/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
    },

    async addBookmark(certId: string, token: string): Promise<void> {
      await apiFetch<void>(`/users/bookmarks/${certId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    },

    async removeBookmark(certId: string, token: string): Promise<void> {
      await apiFetch<void>(`/users/bookmarks/${certId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    },

    async getBookmarks(token: string): Promise<Certification[]> {
      return apiFetch<Certification[]>('/users/bookmarks', {
        headers: { Authorization: `Bearer ${token}` },
      });
    },

    async updateProgress(certId: string, status: string, token: string): Promise<void> {
      await apiFetch<void>(`/users/progress/${certId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
    },
  },
};

// Helper: check if API is reachable
export async function isApiAvailable(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    await fetch(`${API_BASE}/health`, { signal: controller.signal });
    clearTimeout(timeout);
    return true;
  } catch {
    return false;
  }
}
