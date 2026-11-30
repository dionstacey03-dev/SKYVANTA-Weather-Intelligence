import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CalendarDays, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { useLocations } from '@/context/LocationContext';
import { useToast } from '@/context/ToastContext';
import { authService } from '@/services/authService';
import { errorMessage } from '@/services/api';

export default function ProfilePage() {
  const { user, loading, logout } = useAuth();
  const { savedLocations, recentSearches } = useLocations();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setName(user?.full_name ?? ''); setEmail(user?.email ?? ''); }, [user]);

  if (loading) return <p className="py-10 text-center text-sm text-muted-foreground">Loading profile…</p>;
  if (!user) return (
    <div className="space-y-5">
      <PageHeader eyebrow="Account" title="Your profile" description="Sign in to sync your SKYVANTA workspace across devices." />
      <Card className="p-8 text-center">
        <UserRound className="mx-auto h-10 w-10 text-muted-foreground" />
        <p className="mt-4 text-sm text-muted-foreground">You are browsing as a guest. Live weather works without an account.</p>
        <div className="mt-5 flex justify-center gap-2"><Button asChild><Link to="/login">Sign in</Link></Button><Button asChild variant="outline"><Link to="/register">Create account</Link></Button></div>
      </Card>
    </div>
  );

  const save = async () => {
    setBusy(true);
    try { await authService.updateProfile({ full_name: name || null, email }); toast.success('Profile updated'); }
    catch (error) { toast.error(errorMessage(error)); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Your profile" description="Manage your SKYVANTA identity and account activity." badge={user.is_verified ? 'Verified' : 'Unverified'} />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><UserRound className="h-4 w-4 text-primary" />Account details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-muted/20 p-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/25 bg-gradient-to-br from-primary/25 to-violet-500/20 font-display text-xl font-bold text-primary">{user.email[0]?.toUpperCase()}</span>
              <div><div className="font-display text-lg font-semibold">{user.full_name || 'SKYVANTA user'}</div><div className="text-xs text-muted-foreground">{user.email}</div></div>
            </div>
            <div><label htmlFor="profile-name" className="mb-1.5 block text-xs text-muted-foreground">Full name</label><Input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} /></div>
            <div><label htmlFor="profile-email" className="mb-1.5 block text-xs text-muted-foreground">Email</label><Input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div>
            <Button onClick={() => void save()} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle>Account activity</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="h-4 w-4" />Joined</span><span>{new Date(user.created_at).toLocaleDateString()}</span></div>
              <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-muted-foreground"><Bookmark className="h-4 w-4" />Saved locations</span><span>{savedLocations.length}</span></div>
              <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" />Email status</span><Badge variant={user.is_verified ? 'success' : 'warning'}>{user.is_verified ? 'Verified' : 'Pending verification'}</Badge></div>
              <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-muted-foreground"><ShieldCheck className="h-4 w-4" />Password</span><Badge variant="outline">bcrypt hash</Badge></div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-5">
              <Button asChild variant="outline" className="w-full"><Link to="/settings">Manage preferences</Link></Button>
              <Button variant="destructive" className="w-full" onClick={() => void logout()}><LogOut className="h-4 w-4" />Sign out</Button>
              <p className="text-center text-[11px] text-muted-foreground">Recent on-device searches: {recentSearches.length}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
