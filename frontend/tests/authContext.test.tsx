import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { ToastProvider } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import { authService } from '@/services/authService';
import type { AuthUser, UserPreferences } from '@/types/weather';

const user: AuthUser = {
  id: 'user-1',
  email: 'skyvanta@example.com',
  full_name: 'SKYVANTA Tester',
  is_verified: true,
  created_at: '2026-01-01T00:00:00Z',
};

function SessionHarness() {
  const { user: session, logout, refresh } = useAuth();
  return (
    <div>
      <p>{session?.email ?? 'Guest'}</p>
      <button onClick={() => void refresh()}>Refresh session</button>
      <button onClick={() => void logout()}>Sign out</button>
    </div>
  );
}

function renderSession() {
  return render(
    <ToastProvider>
      <SettingsProvider>
        <AuthProvider>
          <SessionHarness />
        </AuthProvider>
      </SettingsProvider>
    </ToastProvider>,
  );
}

describe('authentication session resilience', () => {
  it('preserves the last known session when refresh and logout requests fail', async () => {
    vi.spyOn(authService, 'me')
      .mockResolvedValueOnce({ authenticated: true, user, csrf_token: 'csrf-token' })
      .mockRejectedValueOnce(new ApiError('Service unavailable', 503));
    vi.spyOn(authService, 'preferences').mockResolvedValue({} as UserPreferences);
    vi.spyOn(authService, 'logout').mockRejectedValue(new ApiError('Service unavailable', 503));

    const view = renderSession();
    const email = await screen.findByText(user.email);
    const controls = userEvent.setup();

    await controls.click(screen.getByRole('button', { name: 'Refresh session' }));
    await waitFor(() => expect(email).toBeInTheDocument());
    await controls.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText(/Could not sign out: Service unavailable/)).toBeInTheDocument();
    expect(screen.getByText(user.email)).toBeInTheDocument();
    view.unmount();
  });
});
