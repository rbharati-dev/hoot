import { useEffect, useMemo, useState } from 'react';
import { loadNews, type Lang, type NewsStory, type Profile } from '../lib/data';
import type { Strings } from '../lib/i18n';
import { gameName } from '../lib/i18n';
import { gameToSuggest } from '../lib/discover';
import { readActivity, type GameId } from '../lib/activity';
import { recordSignal } from '../lib/prefs';
import type { StoryStrings } from '../lib/story/strings-en';
import { dailyQuestion, FIRST_QUESTION_ID, loadQuestions, type Question } from '../lib/story/questions';
import { belongsToSomeoneElse, questionEvent, storageProblem, useStory, useStoryLoaded } from '../lib/story/store';
import { storyStats } from '../lib/story/stats';
import { unfinishedRecordings, recoverRecording, discardPieces } from '../lib/story/recorder';
import { adoptRecovered } from '../lib/story/process';
import { count } from '../lib/telemetry';
import { Icon } from './Icon';
import GamePreview from './GamePreview';
import Scene from './Scene';
import { promptOf, type TellIntent } from './story/TellStory';

/**
 * Today: the front page. Three things and nothing else: one headline, one
 * game they haven't tried, one memory to record.
 */
export default function Home({
  t,
  s,
  lang,
  profile,
  tell,
  openMemory,
  openGame,
  openNews,
}: {
  t: Strings;
  s: StoryStrings;
  lang: Lang;
  profile: Profile;
  tell: (i: TellIntent) => void;
  openMemory: (id: string) => void;
  openGame: (g: GameId) => void;
  openNews: () => void;
}) {
  const story = useStory();
  const loaded = useStoryLoaded();

  // ---- one headline: the day's biggest story, with a photo if there is one ----
  const [lead, setLead] = useState<NewsStory | null>(null);
  const [photo, setPhoto] = useState(true);
  useEffect(() => {
    let live = true;
    setPhoto(true);
    void loadNews(lang).then(feed => {
      const top = (feed?.stories ?? []).slice().sort((a, b) => b.importance - a.importance);
      if (live) setLead(top.find(x => x.image) ?? top[0] ?? null);
    });
    return () => {
      live = false;
    };
  }, [lang]);

  // ---- one game ----
  const [suggest] = useState(() => gameToSuggest(readActivity(), new Date()));

  // ---- one memory ----
  const [questions, setQuestions] = useState<Question[]>([]);
  useEffect(() => {
    void loadQuestions().then(setQuestions);
  }, []);
  const isNew = storyStats(story).memories === 0;
  const q = useMemo(() => {
    // A first-time storyteller starts with the simplest question.
    const first = questions.find(x => x.id === FIRST_QUESTION_ID);
    if (isNew && first && !story.questions[first.id]?.skippedAt) return first;
    const pick = dailyQuestion(questions, story);
    if (pick) return pick;
    // Everything was passed over this week: offer them again.
    const again = Object.fromEntries(Object.entries(story.questions).map(([k, v]) => [k, { ...v, skippedAt: undefined }]));
    return dailyQuestion(questions, { ...story, questions: again });
  }, [questions, story, isNew]);
  useEffect(() => {
    if (q) count('story.daily_question_viewed');
  }, [q?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const prompt = q ? promptOf(q, lang) : { title: s.freeQuestion };

  // ---- a recording cut short (only its owner is asked about it) ----
  const [recovered, setRecovered] = useState<Awaited<ReturnType<typeof unfinishedRecordings>>>([]);
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    void unfinishedRecordings().then(async list => {
      const mine = [];
      for (const r of list) if (!(await belongsToSomeoneElse(r.memoryId))) mine.push(r);
      if (live) setRecovered(mine);
    });
    return () => {
      live = false;
    };
  }, [loaded]);
  const done = (rec: string) => setRecovered(x => x.filter(y => y.rec !== rec));

  const hour = new Date().getHours();
  const name = profile.name?.trim() ?? '';
  const greet = hour < 12 ? (name ? s.morning : s.morningNoName) : hour < 18 ? (name ? s.afternoon : s.afternoonNoName) : name ? s.evening : s.eveningNoName;

  return (
    <div className="home">
      <h1>{greet.replace('{n}', name).replace(/[.।]$/, '')}</h1>

      {storageProblem() ? (
        <p className="note-box warn" role="alert">
          {s.storageWarn}
        </p>
      ) : null}
      {recovered.map(r => (
        <div key={r.rec} className="note-box" role="alert">
          <p>{s.recovered}</p>
          <div className="row">
            <button
              className="btn primary"
              onClick={async () => {
                const f = await recoverRecording(r.rec);
                if (f) {
                  await adoptRecovered(r.memoryId, r.rec, f, s.untitled);
                  openMemory(r.memoryId);
                }
                done(r.rec);
              }}
            >
              {s.keepIt}
            </button>
            <button
              className="btn"
              onClick={async () => {
                await discardPieces(r.rec);
                done(r.rec);
              }}
            >
              {s.discard}
            </button>
          </div>
        </div>
      ))}

      <div className={lead ? 'front' : 'front no-news'}>
        {lead && (
          <article className="paper front-news" aria-labelledby="front-news-t">
            {lead.image && photo && (
              <a className="front-photo" href={lead.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
                <img src={lead.image} alt="" referrerPolicy="no-referrer" onError={() => setPhoto(false)} />
              </a>
            )}
            <div className="front-body">
              <button className="kicker linkish" onClick={openNews}>
                {t.news} <Icon name="forward" size={18} />
              </button>
              <h2 id="front-news-t">
                <a href={lead.url} target="_blank" rel="noopener noreferrer">
                  {lead.title}
                </a>
              </h2>
              <p className="muted">{lead.source}</p>
              <a className="btn" href={lead.url} target="_blank" rel="noopener noreferrer" aria-describedby="front-news-t" onClick={() => recordSignal({ kind: 'news', topic: lead.topic })}>
                {s.read}
              </a>
            </div>
          </article>
        )}

        <article className="paper front-game" aria-labelledby="front-game-t">
          <div className="front-preview">
            <GamePreview game={suggest.game} lang={lang} square />
          </div>
          <div className="front-body">
            <p className="kicker">{suggest.daysAgo === null ? s.newToYou : t.discoverGame}</p>
            <h2 id="front-game-t">{gameName(t, suggest.game)}</h2>
            <button className="btn" aria-describedby="front-game-t" onClick={() => openGame(suggest.game)}>
              {t.play}
            </button>
          </div>
        </article>

        <article className="paper front-story" aria-labelledby="front-story-t">
          <Scene of={q?.chapter ?? 'beginnings'} />
          <div className="front-body">
            <p className="kicker">{s.yourStory}</p>
            <h2 id="front-story-t">{prompt.title}</h2>
            <div className="front-actions">
              <button
                className="btn primary"
                onClick={() => {
                  if (q) void questionEvent(q.id, { viewedAt: Date.now() });
                  tell({ mode: 'record', prompt, autoStart: true, fromToday: true });
                }}
              >
                <Icon name="mic" size={24} />
                {s.tellMyStory}
              </button>
              <button className="btn" onClick={() => tell({ mode: 'write', prompt, fromToday: true })}>
                {s.ratherWrite}
              </button>
              {q && (
                <button
                  className="btn"
                  onClick={() => {
                    void questionEvent(q.id, { skippedAt: Date.now() });
                    count('story.daily_question_skipped');
                  }}
                >
                  {s.anotherQuestion}
                </button>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
