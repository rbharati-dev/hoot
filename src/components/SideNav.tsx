// The menu. On a computer it stands at the left; on a phone the same four
// places sit in a bar at the bottom. Every item has its picture and its name.
import type { ReactNode } from 'react';
import type { Tab } from '../App';
import type { Strings } from '../lib/i18n';
import type { StoryStrings } from '../lib/story/strings-en';
import { Icon } from './Icon';

/** The four places, and which of them each page belongs to. */
export const PLACES = ['today', 'story', 'games', 'discover'] as const;
export function placeOf(tab: Tab): Tab {
  if (tab === 'memory' || tab === 'tell') return 'story';
  if (tab === 'progress') return 'games';
  if (['news', 'health', 'memories', 'reflections', 'saved'].includes(tab)) return 'discover';
  return tab;
}

interface Props {
  t: Strings;
  s: StoryStrings;
  tab: Tab;
  setTab: (tab: Tab) => void;
}
const ICON: Record<string, string> = { today: 'home', story: 'book', games: 'grid', discover: 'globe', settings: 'settings' };
const names = ({ t, s }: Pick<Props, 't' | 's'>): Record<string, string> => ({ today: t.today, story: s.navStory, games: s.navPlay, discover: s.navDiscover });

export function BottomNav(p: Props) {
  const label = names(p);
  return (
    <nav className="bottom-nav" aria-label="Hoot">
      {PLACES.map(id => (
        <button key={id} className={placeOf(p.tab) === id ? 'bn-item active' : 'bn-item'} aria-current={placeOf(p.tab) === id ? 'page' : undefined} onClick={() => p.setTab(id)}>
          <Icon name={ICON[id]} size={28} />
          <span>{label[id]}</span>
        </button>
      ))}
    </nav>
  );
}

export default function SideNav({ account, ...p }: Props & { account?: ReactNode }) {
  const label = names(p);
  const item = (id: Tab, text: string) => (
    <button key={id} className={placeOf(p.tab) === id ? 'side-item active' : 'side-item'} aria-current={placeOf(p.tab) === id ? 'page' : undefined} onClick={() => p.setTab(id)}>
      <Icon name={ICON[id]} size={28} />
      <span>{text}</span>
    </button>
  );
  return (
    <aside className="side">
      <button className="brand" onClick={() => p.setTab('today')}>
        Hoot
      </button>
      <nav className="side-nav" aria-label="Main">
        {PLACES.map(id => item(id, label[id]))}
        <span className="side-gap" aria-hidden="true" />
        {account}
        {item('settings', p.t.settings)}
      </nav>
    </aside>
  );
}
