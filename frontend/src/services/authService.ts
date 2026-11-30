import { apiFetch } from './api';
import type { AuthUser, SavedLocation, UserPreferences } from '@/types/weather';

export interface AuthResponse {
  user: AuthUser;
  csrf_token: string;
  message?: string;
}

export const authService = {
  me() {
    return apiFetch<{ authenticated: boolean; user: AuthUser | null; csrf_token?: string }>('/auth/me');
  },
  register(email: string, password: string, fullName?: string) {
    return apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name: fullName || null }),
    });
  },
  login(email: string, password: string) {
    return apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  },
  logout() {
    return apiFetch<{ message: string }>('/auth/logout', { method: 'POST' });
  },
  updateProfile(data: { full_name?: string | null; email?: string }) {
    return apiFetch<AuthUser>('/auth/me', { method: 'PATCH', body: JSON.stringify(data) });
  },
  requestPasswordReset(email: string) {
    return apiFetch<{ message: string }>('/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) });
  },
  resetPassword(token: string, password: string) {
    return apiFetch<{ message: string }>('/auth/password-reset/confirm', { method: 'POST', body: JSON.stringify({ token, password }) });
  },
  preferences() {
    return apiFetch<UserPreferences>('/preferences');
  },
  updatePreferences(data: Partial<UserPreferences>) {
    return apiFetch<UserPreferences>('/preferences', { method: 'PUT', body: JSON.stringify(data) });
  },
  savedLocations() {
    return apiFetch<SavedLocation[]>('/locations');
  },
  saveLocation(location: { name: string; country: string; latitude: number; longitude: number; admin1?: string | null; timezone?: string | null }) {
    return apiFetch<SavedLocation>('/locations', { method: 'POST', body: JSON.stringify(location) });
  },
  updateSavedLocation(id: string, data: { is_favorite?: boolean; is_default?: boolean }) {
    return apiFetch<SavedLocation>(`/locations/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
  },
  deleteSavedLocation(id: string) {
    return apiFetch<{ message: string }>(`/locations/${id}`, { method: 'DELETE' });
  },
  searchHistory() {
    return apiFetch<Array<{ id: string; query: string; location_name: string; latitude: number; longitude: number; searched_at: string }>>('/history', { params: { limit: 30 } });
  },
  notificationHistory() {
    return apiFetch<Array<{ id: string; title: string; body: string; severity: string; is_read: boolean; created_at: string }>>('/notifications', { params: { limit: 50 } });
  },
  markNotificationRead(id: string) {
    return apiFetch<{ message: string }>(`/notifications/${id}/read`, { method: 'POST' });
  },
};
