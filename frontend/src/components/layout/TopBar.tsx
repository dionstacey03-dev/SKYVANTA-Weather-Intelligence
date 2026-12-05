import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronDown, LogIn, LogOut, Menu, Moon, Settings2, Sun, UserRound, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LocationSearch } from '@/components/common/LocationSearch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useSettings } from '@/context/SettingsContext';
import { useAuth } from '@/context/AuthContext';
import { useLocations } from '@/context/LocationContext';
import { authService } from '@/services/authService';
import { relativeTime } from '@/utils/format';
import { cn } from '@/lib/cn';

interface TopBarProps { onOpenMenu: () => void }

export function TopBar({ onOpenMenu }: TopBarProps) {
  const { theme, setTheme } = useSettings();
  const { user, logout } = useAuth();
  const { location } = useLocations();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ['skyvanta', 'notifications'],
    queryFn: authService.notificationHistory,
    enabled: Boolean(user) && notificationsOpen,
    staleTime: 60_000,
  });
  const unread = notifications.filter((item) => !item.is_read).length;

  return (
    <header className="sticky top-0 z-30 flex min-h-[64px] shrink-0 items-center gap-2 border-b border-border/50 bg-background/90 px-2.5 py-2 backdrop-blur-2xl sm:h-[72px] sm:gap-3 sm:px-6 sm:py-0">
      <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 lg:hidden" onClick={onOpenMenu} aria-label="Open navigation" aria-controls="primary-sidebar"><Menu className="h-5 w-5" /></Button>

      <div className="min-w-0 w-full max-w-md flex-1">
        <LocationSearch size="compact" placeholder={`Search locations — currently ${location.name}`} />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1.5">
        <div className="hidden items-center gap-2 rounded-xl border border-border/60 bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground xl:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_theme(colors.emerald.400)]" />
          Live provider connection
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10" aria-label="Switch theme">
              {theme === 'light' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Appearance</DropdownMenuLabel>
            {(['dark', 'light', 'system'] as const).map((option) => (
              <DropdownMenuItem key={option} onClick={() => setTheme(option)} className={cn(theme === option && 'text-primary')}>
                {option === 'dark' ? <Moon className="h-4 w-4" /> : option === 'light' ? <Sun className="h-4 w-4" /> : <Settings2 className="h-4 w-4" />}
                <span className="capitalize">{option}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-10 w-10" aria-label="Notification centre">
              <Bell className="h-[18px] w-[18px]" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unread}</span>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[min(90vw,360px)]">
            <DropdownMenuLabel>Notification history</DropdownMenuLabel>
            {notifications.length === 0 && <p className="px-3 py-5 text-center text-xs text-muted-foreground">No notifications yet. Alerts derived from live conditions will appear here.</p>}
            {notifications.slice(0, 8).map((item) => (
              <DropdownMenuItem key={item.id} onSelect={async () => { await authService.markNotificationRead(item.id); queryClient.invalidateQueries({ queryKey: ['skyvanta', 'notifications'] }); }}>
                <span className="flex-1">
                  <span className="block text-xs font-medium">{item.title}</span>
                  <span className="block text-[11px] text-muted-foreground">{item.body}</span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground/70">{relativeTime(item.created_at)}</span>
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/alerts')}>View all alerts</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 gap-1.5 px-1.5 sm:gap-2 sm:px-2" aria-label="Account menu">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/25 bg-gradient-to-br from-primary/25 to-violet-500/20 text-xs font-bold text-primary">
                {user?.email?.[0]?.toUpperCase() ?? 'S'}
              </span>
              <span className="hidden max-w-[110px] truncate text-xs font-medium sm:block">{user ? user.full_name || user.email.split('@')[0] : 'Guest'}</span>
              <ChevronDown className="hidden h-3 w-3 text-muted-foreground sm:block" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {user ? (
              <>
                <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => navigate('/profile')}><UserRound className="h-4 w-4" />My profile</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/settings')}><Settings2 className="h-4 w-4" />Preferences</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => { void logout(); }} className="text-rose-400"><LogOut className="h-4 w-4" />Sign out</DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuLabel>Weather intelligence for everyone</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => navigate('/login')}><LogIn className="h-4 w-4" />Sign in</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/register')}><UserPlus className="h-4 w-4" />Create account</DropdownMenuItem>
                <DropdownMenuSeparator />
                <p className="px-3 py-1 text-[11px] leading-relaxed text-muted-foreground">Sign in to sync saved locations and preferences. Live weather works without an account.</p>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
