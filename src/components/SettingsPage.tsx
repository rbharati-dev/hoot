import { toast } from '../lib/toast';
import { useState } from 'react';
import { COUNTRIES, INTERESTS, shareFeedUrl, type Lang, type Profile, type Settings } from '../lib/data';
import { interestLabel, LANG_NAMES, type Strings } from '../lib/i18n';
import { REGIONS, REGION_COUNTRIES } from '../lib/regions';

/** A country's name in the reader's language (from the browser). */
function countryName(cc: string, lang: string): string {
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(cc.toUpperCase()) ?? cc.toUpperCase();
  } catch {
    return cc.toUpperCase();
  }
}
import { Icon } from './Icon';
import InstallCard from './InstallCard';
import { eraseStories, getStory, liveMemories } from '../lib/story/store';
import { hasContent } from '../lib/story/stats';
import { fmt, storyStrings } from '../lib/story/strings';
import AccountSection from './AccountSection';
import { useAccount } from './AccountProvider';
import type { AccountView } from './AccountSheet';

interface Props {
  t: Strings;
  settings: Settings;
  setSettings: (s: Settings) => void;
  profile: Profile;
  setProfile: (p: Profile | null) => void;
  openAccount: (v: AccountView) => void;
  go: (tab: 'saved' | 'progress' | 'help') => void;
}

export default function SettingsPage({ t, settings, setSettings, profile, setProfile, openAccount, go }: Props) {
  const { available, account } = useAccount();
  const [copied, setCopied] = useState(false);
  const url = shareFeedUrl(profile, settings.lang);

  const update = (p: Partial<Profile>) => {
    setProfile({ ...profile, ...p });
    toast(t.toastSettings);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast(t.copied);
    } catch {
      window.prompt(t.copyLink, url);
    }
  };

  return (
    <div className="settings">
      <h1>{t.settings}</h1>

      <div className="row settings-links">
        {(['saved', 'progress', 'help'] as const).map(x => (
          <button key={x} className="btn" onClick={() => go(x)}>
            <Icon name={x} size={24} />
            {t[x]}
          </button>
        ))}
      </div>

      <AccountSection t={t} lang={settings.lang} openAccount={openAccount} />

      <section>
        <h2 className="with-icon"><Icon name="textSize" size={28} />{t.textSize}</h2>
        <div className="segmented" role="group" aria-label={t.textSize}>
          {t.sizes.map((label, i) => (
            <button
              key={label}
              className={settings.textSize === i ? 'chip active' : 'chip'}
              aria-pressed={settings.textSize === i}
              onClick={() => setSettings({ ...settings, textSize: i as 0 | 1 | 2 })}
              style={{ fontSize: `${1 + i * 0.15}em` }}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="with-icon"><Icon name="moon" size={28} />{t.darkMode}</h2>
        <div className="segmented" role="group" aria-label={t.darkMode}>
          {[false, true].map(v => (
            <button key={String(v)} className={settings.dark === v ? 'chip active' : 'chip'} aria-pressed={settings.dark === v} onClick={() => setSettings({ ...settings, dark: v })}>
              {v ? t.on : t.off}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="with-icon"><Icon name="contrast" size={28} />{t.highContrast}</h2>
        <div className="segmented" role="group" aria-label={t.highContrast}>
          {[false, true].map(v => (
            <button key={String(v)} className={(settings.contrast === true) === v ? 'chip active' : 'chip'} aria-pressed={(settings.contrast === true) === v} onClick={() => setSettings({ ...settings, contrast: v })}>
              {v ? t.on : t.off}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="with-icon"><Icon name="speaker" size={28} />{t.sound}</h2>
        <div className="segmented" role="group" aria-label={t.sound}>
          {[true, false].map(v => (
            <button key={String(v)} className={(settings.sound !== false) === v ? 'chip active' : 'chip'} aria-pressed={(settings.sound !== false) === v} onClick={() => setSettings({ ...settings, sound: v })}>
              {v ? t.on : t.off}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="with-icon"><Icon name="globe" size={28} />{t.language}</h2>
        <div className="segmented" role="group" aria-label={t.language}>
          {(Object.keys(LANG_NAMES) as Lang[]).map(l => (
            <button key={l} className={settings.lang === l ? 'chip active' : 'chip'} aria-pressed={settings.lang === l} onClick={() => setSettings({ ...settings, lang: l })}>
              {LANG_NAMES[l]}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="with-icon"><Icon name="person" size={28} />{t.aboutYou}</h2>
        <div className="field-row">
          <label>
            <span>{t.bornIn}</span>
            <input
              type="number"
              min={1925}
              max={2005}
              value={profile.born}
              onChange={e => {
                const b = Number(e.target.value);
                if (b >= 1925 && b <= 2005) update({ born: b });
              }}
            />
          </label>
          <label>
            <span>{t.countryQ}</span>
            <select value={profile.country} onChange={e => update({ country: e.target.value })}>
              {COUNTRIES.map(c => (
                <option key={c.code} value={c.code}>
                  {c.name[settings.lang]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t.cityQ}</span>
            <input
              className="text-input"
              type="text"
              autoComplete="off"
              maxLength={80}
              defaultValue={profile.city ?? ''}
              onBlur={e => update({ city: e.target.value.trim().slice(0, 80) || undefined })}
            />
          </label>
          <label>
            <span>{t.liveQ}</span>
            <select value={profile.region ?? ''} onChange={e => update({ region: e.target.value || undefined })}>
              <option value="">{t.liveNone}</option>
              {REGION_COUNTRIES.map(cc => (
                <optgroup key={cc} label={countryName(cc, settings.lang)}>
                  {REGIONS.filter(x => x.country === cc)
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map(x => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
        </div>
        <details className="fold">
        <summary>{t.interests}</summary>
        <div className="checks">
          {INTERESTS.map(i => (
            <label key={i} className="check">
              <input
                type="checkbox"
                checked={profile.likes.includes(i)}
                onChange={e => update({ likes: e.target.checked ? [...profile.likes, i] : profile.likes.filter(x => x !== i) })}
              />
              <span>{interestLabel(t, i)}</span>
            </label>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={profile.hideHeavy} onChange={e => update({ hideHeavy: e.target.checked })} />
          <span>{t.hideHeavy}</span>
        </label>
        </details>
      </section>

      <InstallCard t={t} always />

      <details className="fold">
        <summary>{t.shareFeed}</summary>
        <p className="muted">{t.shareFeedBody}</p>
        <input className="link-box" readOnly value={url} onFocus={e => e.target.select()} aria-label={t.shareFeed} />
        <div className="row">
          <button className="btn primary" onClick={copy}>
            <Icon name={copied ? 'check' : 'copy'} size={24} />
            {copied ? t.copied : t.copyLink}
          </button>
          <a className="btn" href={`mailto:?subject=${encodeURIComponent('Hoot')}&body=${encodeURIComponent(url)}`}>
            <Icon name="share" size={24} />
            {t.email}
          </a>
        </div>
      </details>

      <section>
        <p className="muted">{available ? t.privacyAccount : t.privacy}</p>
        {/* While signed in, Sign out (above) is the way to clear this device: it keeps the account copy safe. */}
        {!account && (
        <button
          className="btn quiet"
          onClick={async () => {
            if (window.confirm(t.resetConfirm)) {
              // Stories are the person's own words and voice: ask about them by name.
              const n = liveMemories(getStory()).filter(hasContent).length;
              if (n && !window.confirm(fmt(storyStrings(settings.lang), 'eraseStories', { n }))) return;
              await eraseStories(null).catch(() => undefined);
              try {
                Object.keys(localStorage)
                  .filter(k => k.startsWith('hoot.'))
                  .forEach(k => localStorage.removeItem(k));
              } catch {
                /* ignore */
              }
              setProfile(null);
            }
          }}
        >
          <Icon name="trash" size={24} />
          {t.resetAll}
        </button>
        )}
      </section>
    </div>
  );
}
