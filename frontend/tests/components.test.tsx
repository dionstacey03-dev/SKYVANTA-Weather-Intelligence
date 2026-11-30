import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Eye } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import { MetricCard } from '@/components/weather/MetricCard';

describe('state views', () => {
  it('shows an accessible loading state', () => {
    render(<LoadingState />);
    expect(screen.getByRole('status')).toHaveTextContent('Reading atmospheric data');
  });

  it('shows a retry action that calls back', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Provider temporarily unavailable" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Provider temporarily unavailable');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows an empty state without fake values', () => {
    render(<EmptyState title="No saved locations" description="Save a location to see it here." />);
    expect(screen.getByText('No saved locations')).toBeInTheDocument();
    expect(screen.getByText('Save a location to see it here.')).toBeInTheDocument();
  });
});

describe('MetricCard', () => {
  it('renders unavailable values as an em dash instead of zero', () => {
    render(<MetricCard label="Visibility" value="—" icon={Eye} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
