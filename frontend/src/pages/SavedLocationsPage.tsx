import { useQuery } from '@tanstack/react-query';
import { Bookmark, Heart, MapPin, Search, Star, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/StateViews';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LocationSearch } from '@/components/common/LocationSearch';
import { useLocations, DEFAULT_LOCATION } from '@/context/LocationContext';
import { authService } from '@/services/authService';
import { locationLabel } from '@/utils/format';
import { useNavigate } from 'react-router-dom';
import type { GeoLocation } from '@/types/weather';

export default function SavedLocationsPage() {
  const { location, savedLocations, recentSearches, setLocation, saveLocation, toggleFavorite, removeLocation, clearRecentSearches } = useLocations();
  const navigate = useNavigate();
  const history = useQuery({ queryKey: ['skyvanta', 'history'], queryFn: authService.searchHistory, staleTime: 60_000 });

  const save = async (loc: GeoLocation) => { await saveLocation(loc); };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Location management"
        title="Saved locations"
        description="Keep your places close. Search worldwide or enter coordinates — no precise location permission required."
        badge={`${savedLocations.length} saved`}
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <div className="flex-1"><LocationSearch placeholder="Search a city to save…" showGeolocation={false} onSelect={(loc) => void save(loc)} /></div>
          <Button variant="outline" onClick={() => void save(DEFAULT_LOCATION)}><Star className="h-4 w-4" />Save Colombo</Button>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 font-display text-base font-semibold">Your places</h2>
        {savedLocations.length === 0 ? (
          <EmptyState title="No saved locations" description="Search for a city above and save it to pin it here. Sign in to sync across devices." icon={Bookmark} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {savedLocations.map((item) => (
              <Card key={item.id} className={item.location.name === location.name ? 'border-primary/40' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /><div><div className="font-medium">{item.location.name}</div><div className="text-[11px] text-muted-foreground">{locationLabel(item.location.name, item.location.admin1, item.location.country)}</div></div></div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={item.is_favorite ? 'Remove favourite' : 'Add favourite'} onClick={() => void toggleFavorite(item.id, !item.is_favorite)}><Heart className={`h-4 w-4 ${item.is_favorite ? 'fill-rose-400 text-rose-400' : ''}`} /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Remove location" onClick={() => void removeLocation(item.id)}><Trash2 className="h-4 w-4 text-muted-foreground hover:text-rose-400" /></Button>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-muted-foreground">{item.location.latitude.toFixed(3)}, {item.location.longitude.toFixed(3)}</span>
                    <Button size="sm" variant="outline" onClick={() => { setLocation(item.location); navigate('/dashboard'); }}>View weather</Button>
                  </div>
                  {item.is_favorite && <Badge variant="secondary" className="mt-3">Favourite</Badge>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-base font-semibold">Recent searches</h2>{recentSearches.length > 0 && <Button size="sm" variant="ghost" onClick={clearRecentSearches}>Clear</Button>}</div>
            {recentSearches.length === 0 ? <p className="text-sm text-muted-foreground">No recent searches on this device.</p> : (
              <div className="space-y-2">{recentSearches.map((item, index) => (
                <button key={`${item.name}-${index}`} onClick={() => { setLocation(item); navigate('/dashboard'); }} className="flex w-full items-center gap-2 rounded-xl border border-border/60 bg-muted/20 p-3 text-left text-sm transition hover:border-primary/30">
                  <Search className="h-3.5 w-3.5 text-muted-foreground" /><span className="flex-1">{item.name}</span><span className="text-[10px] text-muted-foreground">{item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}</span>
                </button>
              ))}</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-3 font-display text-base font-semibold">Account search history</h2>
            {history.data?.length ? (
              <div className="space-y-2">{history.data.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 p-3 text-sm"><span>{item.location_name}</span><span className="text-[10px] text-muted-foreground">{new Date(item.searched_at).toLocaleString()}</span></div>
              ))}</div>
            ) : <p className="text-sm text-muted-foreground">Sign in to record searches across devices. Local recent searches are always available.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
