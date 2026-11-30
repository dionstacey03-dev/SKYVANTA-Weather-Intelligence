import { apiFetch } from './api';
import type { GeoLocation } from '@/types/weather';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  reply: string;
  provider: string;
  grounded: boolean;
  sources: string[];
  conversation_id?: string | null;
  disclaimer: string;
}

export const aiService = {
  ask(message: string, location: GeoLocation, history: ChatMessage[] = []) {
    return apiFetch<ChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        location: {
          name: location.name,
          latitude: location.latitude,
          longitude: location.longitude,
          country: location.country,
          timezone: location.timezone,
        },
        history: history.slice(-8),
      }),
    });
  },
  conversations() {
    return apiFetch<Array<{ id: string; title: string; created_at: string }>>('/ai/conversations', { params: { limit: 20 } });
  },
};
