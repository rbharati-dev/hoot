import { useMemo, useState } from 'react';
import { Icon } from '../Icon';
import type { StoryStrings } from '../../lib/story/strings-en';
import { fmt } from '../../lib/story/strings';
import {
  addChapter,
  chapterById,
  deleteChapter,
  liveMemories,
  memoriesIn,
  mergeChapters,
  moveChapter,
  renameChapter,
  storyText,
  updateBook,
  updateChapter,
  useStory,
  visibleChapters,
} from '../../lib/story/store';
import { hasContent } from '../../lib/story/stats';
import { count } from '../../lib/telemetry';
import { toast } from '../../lib/toast';
import MemoryCard from './MemoryCard';
import Book from './Book';
import Scene from '../Scene';
import { chapterTitle, dateLabel, memoryTitle } from './ui';

/** 'ch:<id>' is one chapter. */
export type LifeView = 'chapters' | 'all' | 'timeline' | 'book' | 'arrange' | `ch:${string}`;

export default function LifeStory({
  s,
  lang,
  uid,
  name,
  born,
  view,
  setView,
  openMemory,
  tell,
}: {
  s: StoryStrings;
  lang: string;
  uid: string | null;
  name: string;
  born?: number;
  view: LifeView;
  setView: (v: LifeView) => void;
  openMemory: (id: string) => void;
  tell: (chapterId?: string) => void;
}) {
  const story = useStory();
  const [editingTitle, setEditingTitle] = useState(false);
  const title = story.book.title || (name ? s.lifeOf.replace('{n}', name) : s.bookTitleDefault);

  const chapters = visibleChapters(story);
  const back = (to: LifeView = 'chapters') => (
    <button className="btn back-btn" onClick={() => setView(to)}>
      <Icon name="back" size={22} /> {s.backToStory}
    </button>
  );
  const add = (chapterId?: string) => (
    <button className="btn primary" onClick={() => tell(chapterId)}>
      <Icon name="mic" size={24} /> {s.addToChapter}
    </button>
  );

  // ---- one chapter ----
  const open = view.startsWith('ch:') ? chapterById(view.slice(3)) : undefined;
  if (open) {
    const ms = memoriesIn(story, open.id).filter(hasContent);
    return (
      <div className="story-page life-story">
        {back()}
        <Scene of={open.preset ?? open.id} className="chapter-photo" />
        <div className="page-head">
          <h1>{chapterTitle(s, open)}</h1>
          {add(open.id)}
        </div>
        {ms.length ? (
          <div className="memory-grid">
            {ms.map(m => (
              <MemoryCard key={m.id} s={s} m={m} uid={uid} onOpen={openMemory} />
            ))}
          </div>
        ) : (
          <p className="muted">{s.emptyChapter}</p>
        )}
      </div>
    );
  }

  // ---- the other views: reading, everything, timeline, arranging ----
  if (view !== 'chapters')
    return (
      <div className="story-page life-story">
        {back()}
        <div className="page-head">
          <h1>{view === 'all' ? s.tabAll : view === 'timeline' ? s.tabTimeline : view === 'arrange' ? s.manageChapters : title}</h1>
        </div>
        {view === 'all' && <Library s={s} uid={uid} openMemory={openMemory} />}
        {view === 'timeline' && <Timeline s={s} born={born} openMemory={openMemory} />}
        {view === 'arrange' && <Arrange s={s} />}
        {view === 'book' &&
          (editingTitle ? (
            <TitleForm s={s} title={story.book.title ?? title} author={story.book.author ?? name} dedication={story.book.dedication ?? ''} onDone={() => setEditingTitle(false)} />
          ) : (
            <>
              <button className="btn no-print" onClick={() => setEditingTitle(true)}>
                <Icon name="pen" size={20} /> {s.editBookTitle}
              </button>
              <Book s={s} lang={lang} name={name} />
            </>
          ))}
      </div>
    );

  // ---- the front of My Story: the book, and its chapters ----
  const loose = memoriesIn(story, null).filter(hasContent);
  return (
    <div className="story-page life-story">
      <h1>{s.navStory}</h1>
      <div className="shelf">
        <section className="shelf-book" aria-label={title}>
          <div className="cloth" aria-hidden="true">
            <span>{title}</span>
          </div>
          <div className="shelf-actions">
            <button
              className="btn"
              onClick={() => {
                count('story.book_preview_opened');
                setView('book');
              }}
            >
              {s.read}
            </button>
            {add()}
          </div>
        </section>
        <div className="shelf-main">
          <ol className="chapter-grid">
            {chapters
              .filter(c => !c.hidden)
              .map(c => {
                const n = memoriesIn(story, c.id).filter(hasContent).length;
                return (
                  <li key={c.id} className="paper photo-tile">
                    <Scene of={c.preset ?? c.id} credit={false} sizes="(min-width: 760px) 260px, 50vw" />
                    <button className="photo-tile-go" onClick={() => setView(`ch:${c.id}`)}>
                      <span>{chapterTitle(s, c)}</span>
                      {n > 0 && (
                        <span className="tile-count" aria-label={fmt(s, 'chapterCount', { n })}>
                          {n}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
          </ol>
          {loose.length > 0 && (
            <section className="loose">
              <h2>{s.noChapter}</h2>
              <div className="memory-grid">
                {loose.map(m => (
                  <MemoryCard key={m.id} s={s} m={m} uid={uid} onOpen={openMemory} />
                ))}
              </div>
            </section>
          )}
          <div className="row shelf-more">
            {liveMemories(story).some(hasContent) && (
              <>
                <button className="btn" onClick={() => setView('all')}>
                  {s.tabAll}
                </button>
                <button className="btn" onClick={() => setView('timeline')}>
                  {s.tabTimeline}
                </button>
              </>
            )}
            <button className="btn" onClick={() => setView('arrange')}>
              {s.manageChapters}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TitleForm({ s, title, author, dedication, onDone }: { s: StoryStrings; title: string; author: string; dedication: string; onDone: () => void }) {
  return (
    <form
      className="ls-title-form"
      onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void updateBook({ title: String(f.get('title') ?? '').slice(0, 120), author: String(f.get('author') ?? '').slice(0, 80), dedication: String(f.get('dedication') ?? '').slice(0, 600) });
        onDone();
      }}
    >
      <label className="field">
        <span>{s.bookTitleLabel}</span>
        <input name="title" className="text-input" defaultValue={title} />
      </label>
      <label className="field">
        <span>{s.authorLabel}</span>
        <input name="author" className="text-input" defaultValue={author} />
      </label>
      <label className="field">
        <span>{s.dedicationLabel}</span>
        <textarea name="dedication" className="text-input" rows={3} defaultValue={dedication} />
      </label>
      <div className="row">
        <button className="btn primary" type="submit">
          {s.save}
        </button>
        <button className="btn" type="button" onClick={onDone}>
          {s.cancel}
        </button>
      </div>
    </form>
  );
}

/** Rename, reorder, hide, merge, add and delete chapters. */
function Arrange({ s }: { s: StoryStrings }) {
  const story = useStory();
  const [renaming, setRenaming] = useState<string | null>(null);
  const chapters = visibleChapters(story);
  return (
    <section aria-label={s.manageChapters}>
      <ol className="chapter-list">
        {chapters.map((c, i, list) => {
            const ms = memoriesIn(story, c.id).filter(hasContent);
            return (
              <li key={c.id} className={`chapter-card${c.hidden ? ' is-hidden' : ''}`}>
                <div className="cc-head">
                  <span className="cc-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="cc-text">
                    {renaming === c.id ? (
                      <form
                        onSubmit={e => {
                          e.preventDefault();
                          const v = String(new FormData(e.currentTarget).get('t') ?? '').trim();
                          if (v) void renameChapter(c.id, v);
                          setRenaming(null);
                        }}
                      >
                        <input name="t" className="text-input" autoFocus defaultValue={chapterTitle(s, c)} aria-label={s.rename} />
                        <button className="btn small-btn" type="submit">
                          {s.save}
                        </button>
                      </form>
                    ) : (
                      <h2 className="cc-title">{chapterTitle(s, c)}</h2>
                    )}
                    <p className="muted">
                      {ms.length > 0 && fmt(s, 'chapterCount', { n: ms.length })}
                      {c.hidden && <span className="badge">{s.hiddenBadge}</span>}
                      {c.private && <span className="badge">{s.privateBadge}</span>}
                    </p>
                  </div>
                </div>
                  <div className="cc-tools">
                    <button className="btn small-btn" onClick={() => setRenaming(c.id)}>
                      <Icon name="pen" size={18} /> {s.rename}
                    </button>
                    <button className="btn small-btn" onClick={() => void moveChapter(c.id, -1)} disabled={i === 0}>
                      ↑ {s.moveUp}
                    </button>
                    <button className="btn small-btn" onClick={() => void moveChapter(c.id, 1)} disabled={i === list.length - 1}>
                      ↓ {s.moveDown}
                    </button>
                    <button className="btn small-btn" onClick={() => void updateChapter(c.id, { hidden: !c.hidden })}>
                      <Icon name={c.hidden ? 'eye' : 'eyeOff'} size={18} /> {c.hidden ? s.show : s.hide}
                    </button>
                    <button className="btn small-btn" onClick={() => void updateChapter(c.id, { private: !c.private })}>
                      <Icon name="lock" size={18} /> {c.private ? s.makeShared : s.makePrivate}
                    </button>
                    {ms.length > 0 && (
                      <label className="merge">
                        <span>{s.mergeInto}</span>
                        <select
                          value=""
                          onChange={e => {
                            if (e.target.value) void mergeChapters(c.id, e.target.value);
                          }}
                        >
                          <option value="">—</option>
                          {chapters
                            .filter(x => x.id !== c.id)
                            .map(x => (
                              <option key={x.id} value={x.id}>
                                {chapterTitle(s, x)}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                    <button className="btn small-btn danger-quiet" onClick={() => !deleteChapter(c.id) && toast(s.cantDeleteChapter, 'bad')}>
                      <Icon name="trash" size={18} /> {s.deleteChapter}
                    </button>
                  </div>
              </li>
            );
          })}
      </ol>
      <button
        className="btn"
        onClick={() => {
          const name = window.prompt(s.newChapterName)?.trim();
          if (name) {
            addChapter(name);
            count('story.chapter_created');
          }
        }}
      >
        <Icon name="book" size={22} /> {s.newChapter}
      </button>
    </section>
  );
}

function Library({ s, uid, openMemory }: { s: StoryStrings; uid: string | null; openMemory: (id: string) => void }) {
  const story = useStory();
  const [q, setQ] = useState('');
  const [chapter, setChapter] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState<'life' | 'recorded'>('recorded');
  const list = useMemo(() => {
    // Forgiving search: every word typed must appear somewhere (title, story, people, places), any order, any case.
    const words = q
      .toLocaleLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .split(/\s+/)
      .filter(Boolean);
    const norm = (x: string) => x.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    return liveMemories(story)
      .filter(hasContent)
      .filter(m => !chapter || (m.chapterId ?? '') === (chapter === '-' ? '' : chapter))
      .filter(m => !status || (status === 'approved' ? m.approved : status === 'review' ? !m.approved && m.revisions.length > 0 : !m.approved && !m.revisions.length))
      .filter(m => {
        if (!words.length) return true;
        const hay = norm(
          [memoryTitle(s, m), storyText(m), m.question ?? '', ...(m.people ?? m.suggested?.people ?? []).map(p => `${p.name ?? ''} ${p.relationship ?? ''}`), ...(m.places ?? m.suggested?.places ?? []), ...(m.suggested?.themes ?? []), String(m.yearStart ?? '')].join(' '),
        );
        return words.every(w => hay.includes(w));
      })
      .sort((a, b) => (sort === 'life' ? (a.yearStart ?? 9999) - (b.yearStart ?? 9999) || a.createdAt - b.createdAt : b.createdAt - a.createdAt));
  }, [story, q, chapter, status, sort, s]);
  return (
    <section aria-label={s.tabAll}>
      <div className="lib-filters">
        <label className="field grow">
          <span>{s.search}</span>
          <input type="search" className="text-input" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        <label className="field">
          <span>{s.filterChapter}</span>
          <select value={chapter} onChange={e => setChapter(e.target.value)}>
            <option value="">{s.all}</option>
            {visibleChapters(story).map(c => (
              <option key={c.id} value={c.id}>
                {chapterTitle(s, c)}
              </option>
            ))}
            <option value="-">{s.noChapter}</option>
          </select>
        </label>
        <label className="field">
          <span>{s.filterStatus}</span>
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">{s.all}</option>
            <option value="draft">{s.statusDraft}</option>
            <option value="review">{s.statusReview}</option>
            <option value="approved">{s.statusApproved}</option>
          </select>
        </label>
        <label className="field">
          <span>{s.sortBy}</span>
          <select value={sort} onChange={e => setSort(e.target.value as 'life' | 'recorded')}>
            <option value="recorded">{s.sortRecorded}</option>
            <option value="life">{s.sortLife}</option>
          </select>
        </label>
      </div>
      <p className="sr-only" role="status">
        {list.length}
      </p>
      {list.length ? (
        <div className="memory-grid">
          {list.map(m => (
            <MemoryCard key={m.id} s={s} m={m} uid={uid} onOpen={openMemory} />
          ))}
        </div>
      ) : (
        liveMemories(story).some(hasContent) && <p className="muted">{s.noMatches}</p>
      )}
    </section>
  );
}

function Timeline({ s, born, openMemory }: { s: StoryStrings; born?: number; openMemory: (id: string) => void }) {
  const story = useStory();
  const ms = liveMemories(story).filter(hasContent);
  const dated = ms.filter(m => m.yearStart).sort((a, b) => a.yearStart! - b.yearStart! || (a.yearEnd ?? a.yearStart!) - (b.yearEnd ?? b.yearStart!));
  const undated = ms.filter(m => !m.yearStart);
  return (
    <section aria-label={s.tabTimeline}>
      <ol className="timeline">
        {born && (
          <li className="tl-item tl-born">
            <span className="tl-year">{born}</span>
            <span className="tl-title">{s.born.replace('{y}', String(born))}</span>
          </li>
        )}
        {dated.map(m => (
          <li key={m.id} className={`tl-item${m.datePrecision !== 'exact_year' ? ' approx' : ''}`}>
            <span className="tl-year">{dateLabel(s, m)}</span>
            <button className="tl-title linkish" onClick={() => openMemory(m.id)}>
              {memoryTitle(s, m)}
            </button>
          </li>
        ))}
      </ol>
      {undated.length > 0 && (
        <>
          <h2>{s.undated}</h2>
          <ul className="tl-undated">
            {undated.map(m => (
              <li key={m.id}>
                <button className="linkish" onClick={() => openMemory(m.id)}>
                  {memoryTitle(s, m)}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
