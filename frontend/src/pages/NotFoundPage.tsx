import { Link } from 'react-router-dom';
import { CloudOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SkyvantaLogo } from '@/components/brand/SkyvantaLogo';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <SkyvantaLogo />
      <CloudOff className="mt-12 h-12 w-12 text-muted-foreground" />
      <h1 className="mt-5 font-display text-3xl font-bold">Route not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">This part of the atmosphere does not exist. Return to your SKYVANTA dashboard.</p>
      <Button asChild className="mt-6"><Link to="/dashboard">Back to dashboard</Link></Button>
    </div>
  );
}
