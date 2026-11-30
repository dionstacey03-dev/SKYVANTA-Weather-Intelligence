import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { SkyvantaLogo } from '@/components/brand/SkyvantaLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { InlineError } from '@/components/common/StateViews';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { errorMessage } from '@/services/api';
import { authService } from '@/services/authService';

function AuthLayout({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="pointer-events-none fixed inset-0 bg-sky-glow" aria-hidden="true" />
      <div className="relative w-full max-w-md">
        <Link to="/dashboard" className="mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to dashboard</Link>
        <div className="mb-6 flex justify-center"><SkyvantaLogo /></div>
        <Card className="border-primary/15">
          <CardContent className="p-7">
            <h1 className="font-display text-2xl font-bold">{title}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
            {children}
          </CardContent>
        </Card>
        <p className="mt-5 text-center text-[11px] text-muted-foreground">Secure accounts · bcrypt password hashing · HttpOnly cookies · CSRF protection</p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to="/profile" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(null);
    try { await login(email, password); navigate('/dashboard'); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to sync your SKYVANTA workspace.">
      <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
        <div><label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-muted-foreground">Email address</label><div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="login-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="pl-10" placeholder="you@example.com" /></div></div>
        <div><label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-muted-foreground">Password</label><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="login-password" type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="pl-10" placeholder="••••••••" /></div></div>
        {error && <InlineError message={error} />}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Sign in</Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">New to SKYVANTA? <Link to="/register" className="text-primary hover:underline">Create an account</Link></p>
      <ForgotPassword />
    </AuthLayout>
  );
}

function ForgotPassword() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const { toast } = useToast();
  if (!open) return <button className="mt-3 w-full text-center text-[11px] text-muted-foreground hover:text-primary" onClick={() => setOpen(true)}>Forgot your password?</button>;
  return (
    <div className="mt-4 rounded-xl border border-border/60 bg-muted/20 p-3">
      <Input type="email" placeholder="Your email address" value={email} onChange={(event) => setEmail(event.target.value)} />
      <Button size="sm" variant="outline" className="mt-2 w-full" onClick={async () => {
        try { const result = await authService.requestPasswordReset(email); toast.info(result.message); setOpen(false); }
        catch (error) { toast.error(errorMessage(error)); }
      }}>Send reset link</Button>
    </div>
  );
}

export function RegisterPage() {
  const { register, user, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to="/profile" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 10) { setError('Use at least 10 characters for your password.'); return; }
    setBusy(true); setError(null);
    try { await register(email, password, name || undefined); toast.info('Account created'); navigate('/dashboard'); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Save locations, sync preferences and keep alert settings across devices.">
      <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
        <div><label htmlFor="reg-name" className="mb-1.5 block text-xs font-medium text-muted-foreground">Full name (optional)</label><div className="relative"><UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="reg-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="pl-10" placeholder="Your name" /></div></div>
        <div><label htmlFor="reg-email" className="mb-1.5 block text-xs font-medium text-muted-foreground">Email address</label><div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="reg-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="pl-10" placeholder="you@example.com" /></div></div>
        <div><label htmlFor="reg-password" className="mb-1.5 block text-xs font-medium text-muted-foreground">Password</label><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="reg-password" type="password" required minLength={10} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="pl-10" placeholder="At least 10 characters" /></div><p className="mt-1 text-[10px] text-muted-foreground">Minimum 10 characters. Stored only as a bcrypt hash.</p></div>
        {error && <InlineError message={error} />}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Create account</Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">Already have an account? <Link to="/login" className="text-primary hover:underline">Sign in</Link></p>
    </AuthLayout>
  );
}
