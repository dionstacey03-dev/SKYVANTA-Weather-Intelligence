import { Bike, Footprints, Mountain, PersonStanding, Tent } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { InsightResponse } from '@/types/weather';

const ICONS = [Footprints, PersonStanding, Bike, Mountain, Tent];

export function ActivityRecommendations({ insights }: { insights: InsightResponse }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Outdoor suitability</CardTitle>
        <p className="text-xs text-muted-foreground">Derived from actual forecast values · not a safety guarantee</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {insights.activity_scores.map((activity, index) => {
          const Icon = ICONS[index % ICONS.length] ?? Footprints;
          return (
            <div key={activity.activity} className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium"><Icon className="h-4 w-4 text-primary" />{activity.activity}</span>
                <span className="font-display text-sm font-semibold text-primary">{activity.score}/100</span>
              </div>
              <Progress className="mt-2.5" value={activity.score} />
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{activity.reason}</p>
            </div>
          );
        })}
        <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] leading-relaxed text-amber-200/80">{insights.uncertainty}</p>
      </CardContent>
    </Card>
  );
}
