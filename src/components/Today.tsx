import { useEffect, useRef, useState } from 'react';
import { store, type Lang, type Profile } from '../lib/data';
import { completeToday, getStreak, isTodayDone, todaysSet, tuneRound, type DailySet, type Streak } from '../lib/daily';
import { win } from '../lib/sound';
import { recordSignal } from '../lib/prefs';
import type { Strings } from '../lib/i18n';
import type { AccountResult, AccountView } from './AccountSheet';
import MemoryCard from './MemoryCard';
import MoreYours from './MoreYours';
import NameThatTune from './NameThatTune';
import NextDisc from './NextDisc';
import { Icon } from './Icon';

interface Props {
  t: Strings;
  lang: Lang;
  profile: Profile;
  /** Leaves the five for the rest of the memories. */
  onBrowse: () => void;
  /** Tells the page around it when the five take over the screen. */
  onOpen: (open: boolean) => void;
  onProfile: (p: Profile) => void;
  openAccount?: (v: AccountView, after?: (r?: AccountResult) => void) => void;
}

/** Today's five: a small daily set of memories that ends on a song, and keeps the streak. */
export default function Today({ t, lang, profile, onBrowse, onOpen, onProfile, openAccount }: Props) {
  const [streak, setStreak] = useState<Streak>(() => getStreak());
  const [set, setSet] = useState<DailySet | null>(null); // the day's run, once started
  const [i, setI] = useState(0); // step index across memories then the tune
  const [doneToday, setDoneToday] = useState(() => isTodayDone());
  const [finished, setFinished] = useState(false);
  const [swappedTune, setSwappedTune] = useState(false);


  const swaps = useRef(0); // how many times the song game has swapped songs
  const start = async () => {
    swaps.current = 0;
    const s = await todaysSet(profile, store.hidden(), lang);
    onOpen(true);
    setSet(s);
    setI(0);
    setFinished(false);
    window.scrollTo({ top: 0 });
  };

  // Total steps = memory cards, plus one if there's a tune round to finish on.
  const steps = set ? set.memories.length + (set.tune ? 1 : 0) : 0;

  const finish = () => {
    win();
    setStreak(completeToday());
    setDoneToday(true);
    setFinished(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // When the current memory appeared, to tell a quick skip from a good read.
  const shownAt = useRef<{ i: number; at: number } | null>(null);
  useEffect(() => {
    shownAt.current = { i, at: Date.now() };
  }, [i, set]);

  const next = () => {
    if (!set) return;
    const cur = set.memories[i];
    if (cur && shownAt.current?.i === i) recordSignal({ kind: 'view', card: cur, ms: Date.now() - shownAt.current.at });
    if (i + 1 < steps) {
      setI(i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finish();
    }
  };

  // ---- running through the set ----
  if (set && !finished) {
    const onTune = set.tune && i >= set.memories.length;
    const counter = (
      <div className="feed-top">
        <span className="muted">
          <Icon name="play" size={18} /> <strong className="year-now">{t.todaysSet}</strong> · {i + 1} {t.of} {steps}
        </span>
      </div>
    );
    if (onTune && set.tune) {
      return (
        <div className="feed">
          {counter}
          <NameThatTune
            t={t}
            lang={lang}
            tune={set.tune}
            onDone={finish}
            doneLabel={t.setDone}
            doneIcon="check"
            autoPlay={swappedTune}
            onUnavailable={async () => {
              // Swap in another song, twice at most; if none can play, end the
              // set kindly rather than cycling through song after song.
              swaps.current++;
              const next = swaps.current <= 2 ? await tuneRound(profile, lang) : null;
              if (next) {
                setSwappedTune(true);
                setSet(s => (s ? { ...s, tune: next } : s));
              } else finish();
            }}
          />
        </div>
      );
    }
    const card = set.memories[i];
    return (
      <div className="feed">
        {counter}
        <div className="feed-stage">
          <MemoryCard key={card.id} t={t} lang={lang} card={card} age={card.year - profile.born}>
            <div className="actions">
              <button className="btn primary big next" onClick={next}>
                <Icon name={i + 1 < steps ? 'next' : 'check'} size={28} />
                {i + 1 < steps ? t.next : t.setDone}
              </button>
            </div>
          </MemoryCard>
          <NextDisc animKey={card.id} label={i + 1 < steps ? t.next : t.setDone} icon={i + 1 < steps ? 'next' : 'check'} onClick={next} />
        </div>
      </div>
    );
  }

  // ---- completion ----
  if (finished) {
    return (
      <div className="today">
        <div className="streak-card big">
          <span className="streak-flame" aria-hidden="true">
            <Icon name="flame" size={36} />
          </span>
          <strong>{t.streakDays(streak.count)}</strong>
          {streak.best > 1 && <span className="muted">{t.bestStreak(streak.best)}</span>}
        </div>
        <h1 className="with-icon">
          <Icon name="check" size={32} />
          {t.setDone}
        </h1>
        <p className="muted">{t.comeBackTomorrow}</p>
        <MoreYours t={t} profile={profile} onProfile={onProfile} openAccount={openAccount} />
        <button className="btn" onClick={() => {
          setFinished(false);
          setSet(null);
          onOpen(false);
          onBrowse();
        }}>
          {t.browseAll}
          <Icon name="forward" size={22} />
        </button>
      </div>
    );
  }

  // ---- the way in ----
  return (
    <section className="paper five" aria-labelledby="five-title">
      <h2 id="five-title">{t.todaysSet}</h2>
      {streak.count > 0 && (
        <span className="streak-card" aria-label={t.streakDays(streak.count)}>
          <span className="streak-flame" aria-hidden="true">
            <Icon name="flame" size={24} />
          </span>
          <strong>{t.streakDays(streak.count)}</strong>
        </span>
      )}
      <button className="btn" onClick={start} aria-label={doneToday ? t.resumeSet : t.startSet}>
        <Icon name={doneToday ? 'check' : 'play'} size={22} />
        {doneToday ? t.setDone : t.play}
      </button>
    </section>
  );
}
