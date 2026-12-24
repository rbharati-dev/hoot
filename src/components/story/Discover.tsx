import type { Strings } from '../../lib/i18n';
import type { StoryStrings } from '../../lib/story/strings-en';
import type { Tab } from '../../App';
import Scene from '../Scene';

/** Explore: news, health, the years they were young, and a quiet thought. */
export default function Discover({ s, t, setTab }: { s: StoryStrings; t: Strings; setTab: (t: Tab) => void }) {
  const tiles: [Tab, string, string][] = [
    ['news', t.news, 'news'],
    ['health', t.health, 'health'],
    ['memories', s.discoverMemories, 'years'],
    ['reflections', t.reflections, 'reflections'],
  ];
  return (
    <div className="explore">
      <h1>{s.navDiscover}</h1>
      <div className="explore-grid">
        {tiles.map(([tab, label, scene]) => (
          <div key={tab} className="paper photo-tile">
            <Scene of={scene} />
            <button className="photo-tile-go" onClick={() => setTab(tab)}>
              {label}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
