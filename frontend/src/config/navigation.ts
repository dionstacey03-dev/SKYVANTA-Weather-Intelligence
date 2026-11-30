import {
  BellRing, Bookmark, CloudSun, FileBarChart2, GitCompare, Globe2, History, LayoutDashboard, Map,
  Plane, Settings2, Sparkles, UserRound, Wind, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  description: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Observe',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, description: 'Live conditions at a glance' },
      { label: 'Forecast', path: '/forecast', icon: CloudSun, description: 'SKYVANTA Predict outlook' },
      { label: 'Weather Maps', path: '/maps', icon: Map, description: 'Interactive atmospheric layers' },
      { label: 'Air Quality', path: '/air-quality', icon: Wind, description: 'Pollutants and health guidance' },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      { label: 'Weather Alerts', path: '/alerts', icon: BellRing, description: 'Thresholds and official warnings' },
      { label: 'Comparison', path: '/comparison', icon: GitCompare, description: 'Compare selected locations' },
      { label: 'Historical', path: '/historical', icon: History, description: 'Past weather records' },
      { label: 'Travel Weather', path: '/travel', icon: Plane, description: 'Plan around the forecast' },
      { label: 'Sri Lanka', path: '/sri-lanka', icon: Globe2, description: 'Regional intelligence' },
      { label: 'Reports', path: '/reports', icon: FileBarChart2, description: 'Downloadable PDF briefings' },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { label: 'SKYVANTA AI', path: '/ai', icon: Sparkles, description: 'Grounded weather assistant' },
      { label: 'Saved Locations', path: '/locations', icon: Bookmark, description: 'Your places and favourites' },
      { label: 'Settings', path: '/settings', icon: Settings2, description: 'Units, theme and preferences' },
      { label: 'Profile', path: '/profile', icon: UserRound, description: 'Account and security' },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);
