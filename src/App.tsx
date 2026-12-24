import Toaster from './components/Toaster';
import { count } from './lib/telemetry';
import type { GameId } from './lib/activity';
import { useEffect, useMemo, useRef, useState } from 'react';
import { store, profileFromUrl, type Profile, type Settings, type Lang, COUNTRIES } from './lib/data';
import { setSoundEnabled } from './lib/sound';
import { STRINGS } from './lib/i18n';
import Onboarding from './components/Onboarding';
import Today from './components/Today';
import Feed from './components/Feed';
import Reflections from './components/Reflections';
import Health from './components/Health';
import News from './components/News';
import Saved from './components/Saved';
import SettingsPage from './components/SettingsPage';
import Games from './components/Games';
import PlusProvider from './components/PlusProvider';
import AccountProvider, { useAccount } from './components/AccountProvider';
import AccountSheet, { type AccountResult, type AccountView } from './components/AccountSheet';
import SupportSheet from './components/SupportSheet';
import About from './components/About';
import { ABOUT } from './lib/about';
import { markAsked, readAsk, readUsage, recordMinute, recordVisit, shouldAsk } from './lib/supportNudge';
import { Icon } from './components/Icon';
import Progress from './components/Progress';
import SideNav, { BottomNav, placeOf } from './components/SideNav';
import Help from './components/Help';
import Tutorial, { TOUR_STEPS, gameSteps } from './components/Tutorial';
import Home from './components/Home';
import LifeStory, { type LifeView } from './components/story/LifeStory';
import MemoryPage from './components/story/MemoryPage';
import TellStory, { type TellIntent } from './components/story/TellStory';
import Discover from './components/story/Discover';
import StoryCloud from './components/story/StoryCloud';
import StorySettings from './components/story/StorySettings';
import { storyStrings } from './lib/story/strings';
import { loadStory } from './lib/story/store';
import type { TutorialStepId } from './lib/tutorialText';

export type Tab = 'today' | 'story' | 'tell' | 'discover' | 'memory' | 'news' | 'memories' | 'health' | 'reflections' | 'games' | 'saved' | 'settings' | 'help' | 'progress' | 'about';

function CrashTest(): null {
  // Used by the automated tests to check the recovery screen.
  throw new Error('crash test');
}
const crashTest = new URLSearchParams(window.location.search).has('crashtest');

export default function App() {
  return crashTest ? (
    <CrashTest />
  ) : (
    <AccountProvider>
      <Hoot />
    </AccountProvider>
  );
}

type Sheet = { kind: 'account'; view: AccountView; after?: (r?: AccountResult) => void } | { kind: 'support'; nudgeDays?: number } | null;

function Hoot() {
  const { available, ready, account, dataVersion } = useAccount();
  const fromUrl = useMemo(() => profileFromUrl(), []);
  const [settings, setSettingsState] = useState<Settings>(() => {
    const s = store.settings();
    if (fromUrl.lang) return { ...s, lang: fromUrl.lang };
    if (fromUrl.profile && !store.profile()) {
      const c = COUNTRIES.find(x => x.code === fromUrl.profile!.country);
      if (c) return { ...s, lang: c.lang };
    }
    return s;
  });
  const [profile, setProfileState] = useState<Profile | null>(() => {
    // A shared link sets up this device (before the feed reads its position).
    if (fromUrl.profile) {
      if (JSON.stringify(store.profile()) !== JSON.stringify(fromUrl.profile)) store.setPosition(0);
      store.setProfile(fromUrl.profile);
    }
    return fromUrl.profile ?? store.profile();
  });
  // A shared link (feed or single memory) opens straight into the feed, as
  // promised; a normal visit opens on Today, the daily ritual home.
  const [tab, setTabState] = useState<Tab>(fromUrl.profile || fromUrl.card ? 'memories' : 'today');
  // Tapping a tab always opens its front page (e.g. Games goes back to the list).
  const [visit, setVisit] = useState(0);
  // Which part of the About page to open (About, Privacy or Contact).
  const [aboutSection, setAboutSection] = useState<'about' | 'privacy' | 'contact'>('about');
  const openAbout = (s: 'about' | 'privacy' | 'contact') => {
    setAboutSection(s);
    setTab('about');
  };
  // A game picked on the welcome screen, opened straight away on the Games tab.
  const [startGame, setStartGame] = useState<GameId | null>(null);
  const setTab = (next: Tab) => {
    count(`tab.${next}`);
    if (next !== 'games') setStartGame(null);
    if (next === 'story') setLifeView('chapters');
    setFiveOpen(false);
    setTabState(next);
    setVisit(v => v + 1);
    window.scrollTo({ top: 0 });
  };
  const [focusCard, setFocusCard] = useState<string | null>(fromUrl.card);
  // Life story: which memory is open, what Tell a Story should start with, which My Story view.
  const [memoryId, setMemoryId] = useState<string | null>(null);
  const [tellIntent, setTellIntent] = useState<TellIntent>({ mode: 'menu' });
  const [lifeView, setLifeView] = useState<LifeView>('chapters');
  useEffect(() => {
    void loadStory();
  }, []);
  const openMemory = (id: string) => {
    setMemoryId(id);
    setTab('memory');
    window.scrollTo({ top: 0 });
  };
  const tell = (i: TellIntent) => {
    setTellIntent(i);
    setTab('tell');
    window.scrollTo({ top: 0 });
  };
  // The intro slides and the tour no longer run on the first visit (they're
  // under Help); a new visitor goes straight into today's five instead.
  const [, setShowIntro] = useState(() => !store.seenIntro());
  // Today's five fill the page while they run (the memories below step aside).
  const [fiveOpen, setFiveOpen] = useState(false);
  // null = closed; otherwise the steps to show (from Help, or a game's "How to play").
  const [tutorial, setTutorial] = useState<readonly TutorialStepId[] | null>(null);
  const t = STRINGS[settings.lang];
  const ss = storyStrings(settings.lang);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [flash, setFlash] = useState<'signed-out' | 'deleted' | null>(null);

  // Count days and minutes of use, for the occasional "Support Hoot" ask.
  useEffect(() => {
    recordVisit();
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        recordMinute();
        recordVisit(); // a session that runs past midnight counts the new day
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);
  // On the welcome screen only, after a calm moment, and never over something else.
  const quiet = tab === 'today' && !sheet && !tutorial && !!profile;
  useEffect(() => {
    if (!quiet || !shouldAsk(readUsage(), readAsk(), new Date())) return;
    const id = window.setTimeout(() => {
      markAsked();
      count('donate.nudge_shown');
      setSheet({ kind: 'support', nudgeDays: readUsage().days.length });
    }, 15_000);
    return () => window.clearTimeout(id);
  }, [quiet]);

  // Progress that arrived from (or was removed for) an account takes effect
  // straight away: settings, profile and the intro flag are read again.
  const seenVersion = useRef(dataVersion);
  useEffect(() => {
    if (seenVersion.current === dataVersion) return;
    seenVersion.current = dataVersion;
    setSettingsState(store.settings());
    setProfileState(store.profile()); // gone after sign-out: back to the welcome screen
    if (store.seenIntro()) setShowIntro(false);
  }, [dataVersion]);

  const openAccount = (view: AccountView, after?: (r?: AccountResult) => void) => setSheet({ kind: 'account', view, after });
  const closeSheet = (r?: AccountResult) => {
    const after = sheet?.kind === 'account' ? sheet.after : undefined;
    setSheet(null);
    if (r === 'signed-out' || r === 'deleted') setFlash(r);
    after?.(r);
  };
  const overlays = (
    <>
      {flash && (
        <div className="acct-flash" role="status">
          <Icon name="check" size={26} />
          <span>{flash === 'deleted' ? t.acctDeleted : t.acctSignedOut}</span>
          <button className="acct-flash-close" aria-label={t.close} onClick={() => setFlash(null)}>
            <Icon name="close" size={24} />
          </button>
        </div>
      )}
      {sheet?.kind === 'account' && <AccountSheet t={t} lang={settings.lang} initial={sheet.view} onClose={closeSheet} />}
      {sheet?.kind === 'support' && <SupportSheet t={t} nudgeDays={sheet.nudgeDays} onClose={() => setSheet(null)} />}
    </>
  );

  // Tidy the address bar once a shared link has been read.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', '/');
  }, []);

  useEffect(() => {
    store.setSettings(settings);
    const root = document.documentElement;
    root.dataset.theme = settings.dark ? 'dark' : 'light';
    root.dataset.size = String(settings.textSize);
    root.dataset.contrast = settings.contrast ? 'high' : 'normal';
    root.lang = settings.lang;
    setSoundEnabled(settings.sound !== false);
  }, [settings]);

  const setSettings = (s: Settings) => setSettingsState(s);
  const setProfile = (p: Profile | null) => {
    store.setProfile(p);
    store.setPosition(0);
    setProfileState(p);
  };
  const setLang = (lang: Lang) => setSettings({ ...settings, lang });

  if (!profile) {
    return (
      <>
        <Onboarding t={t} slogan={ss.slogan} nameQ={ss.nameQ} lang={settings.lang} setLang={setLang} onDone={p => { store.setSeenIntro(true); setShowIntro(false); setProfile(p); setTab('today'); }} openAccount={openAccount} />
        {overlays}
      </>
    );
  }


  const uid = account?.uid ?? null;

  return (
    <>
    <PlusProvider key={dataVersion}>
    <Toaster closeLabel={t.close} />
    <div className="app">
      <SideNav
        t={t}
        s={ss}
        tab={tab}
        setTab={setTab}
        account={
          available && ready ? (
            <button className={account ? 'side-item acct-top signed' : 'side-item acct-top'} onClick={() => openAccount(account ? 'account' : 'signin')}>
              <Icon name="person" size={28} />
              <span>{t.acctButton}</span>
            </button>
          ) : null
        }
      />
      <div className="col">
      <header className="topbar">
        <button className="brand" onClick={() => setTab('today')}>
          Hoot
        </button>
        <button className="top-settings" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => setTab('settings')}>
          <Icon name="settings" size={26} />
          <span>{t.settings}</span>
        </button>
      </header>
      <main className={['today', 'news', 'games', 'story', 'discover', 'tell'].includes(tab) ? 'page wide' : 'page'} data-place={placeOf(tab)}>
        {tab === 'today' && (
          <Home
            key={visit}
            t={t}
            s={ss}
            lang={settings.lang}
            profile={profile}
            tell={tell}
            openMemory={openMemory}
            openGame={g => {
              setTab('games');
              setStartGame(g);
            }}
            openNews={() => setTab('news')}
          />
        )}
        {tab === 'story' && (
          <LifeStory
            s={ss}
            lang={settings.lang}
            uid={uid}
            name={profile.name ?? ''}
            born={profile.born}
            view={lifeView}
            setView={setLifeView}
            openMemory={openMemory}
            tell={chapterId => tell(chapterId ? { mode: 'menu', chapterId } : { mode: 'menu' })}
          />
        )}
        {tab === 'memory' && memoryId && (
          <MemoryPage
            key={memoryId}
            s={ss}
            lang={settings.lang}
            id={memoryId}
            uid={uid}
            onBack={() => setTab('story')}
            onRecordMore={id => tell({ mode: 'record', memoryId: id })}
            onAnswer={q => tell({ mode: 'record', prompt: { title: q, kicker: ss.followUpsTitle } })}
          />
        )}
        {tab === 'tell' && <TellStory key={visit} s={ss} lang={settings.lang} uid={uid} intent={tellIntent} openMemory={openMemory} goToday={() => setTab('today')} />}
        {tab === 'discover' && <Discover s={ss} t={t} setTab={setTab} />}
        {tab === 'memories' && (
          <div className="years">
            {!fiveOpen && <h1>{ss.discoverMemories}</h1>}
            {!focusCard && (
              <Today
                key={visit}
                t={t}
                lang={settings.lang}
                profile={profile}
                onOpen={setFiveOpen}
                onBrowse={() => window.scrollTo({ top: 0 })}
                onProfile={p => {
                  store.setProfile(p);
                  setProfileState(p);
                }}
                openAccount={openAccount}
              />
            )}
            {!fiveOpen && <Feed t={t} lang={settings.lang} profile={profile} focusCard={focusCard} clearFocus={() => setFocusCard(null)} openSettings={() => setTab('settings')} />}
          </div>
        )}
        {tab === 'news' && <News key={visit} t={t} lang={settings.lang} profile={profile} />}
        {tab === 'health' && <Health key={visit} t={t} lang={settings.lang} />}
        {tab === 'reflections' && <Reflections key={visit} t={t} lang={settings.lang} profile={profile} />}
        {tab === 'games' && <Games key={`${visit}-${startGame ?? ''}`} t={t} lang={settings.lang} profile={profile} startGame={startGame ?? undefined} openProgress={() => setTab('progress')} howToPlay={g => setTutorial(gameSteps(g))} />}
        {tab === 'progress' && <Progress key={visit} t={t} lang={settings.lang} />}
        {tab === 'saved' && <Saved t={t} lang={settings.lang} profile={profile} />}
        {tab === 'settings' && (
          <>
            <SettingsPage t={t} settings={settings} setSettings={setSettings} profile={profile} setProfile={setProfile} openAccount={openAccount} go={setTab} />
            <StorySettings
              s={ss}
              profile={profile}
              setProfile={p => {
                store.setProfile(p);
                setProfileState(p);
              }}
              uid={uid}
            />
          </>
        )}
        {tab === 'about' && <About key={`${visit}-${aboutSection}`} lang={settings.lang} section={aboutSection} />}
        {tab === 'help' && <Help key={visit} t={t} lang={settings.lang} onTutorial={() => setTutorial(TOUR_STEPS)} />}
      </main>
      <footer className="foot">
        <nav className="foot-links" aria-label={ABOUT[settings.lang].title}>
          <button onClick={() => openAbout('about')}>{ABOUT[settings.lang].title}</button>
          <button onClick={() => openAbout('privacy')}>{ABOUT[settings.lang].privacy}</button>
          <button onClick={() => openAbout('contact')}>{ABOUT[settings.lang].contact}</button>
        </nav>
        <button className="foot-support" onClick={() => setSheet({ kind: 'support' })}>
          <Icon name="heart" size={20} />
          {t.supportLink}
        </button>
      </footer>
      </div>
      <BottomNav t={t} s={ss} tab={tab} setTab={setTab} />
      <StoryCloud lang={settings.lang} />
    </div>
    {tutorial !== null && <Tutorial lang={settings.lang} steps={tutorial} onClose={() => setTutorial(null)} />}
    </PlusProvider>
    {overlays}
    </>
  );
}
