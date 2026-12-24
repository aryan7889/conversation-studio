import { FlaskConical, Mic } from 'lucide-react';
import { HOME, Link } from '../router';
import type { AssistantState } from '../state/types';

export type Source = 'mic' | 'demo';

interface Props {
  title: string;
  source: Source;
  micSupported: boolean;
  /** Switching starts a new conversation, so it waits until recording is over. */
  canSwitch: boolean;
  onSource(source: Source): void;
  language: string;
  languages: readonly (readonly [tag: string, label: string])[];
  onLanguage(tag: string): void;
  previewState: AssistantState | null;
  onPreviewState(state: AssistantState | null): void;
}

const STATES: (AssistantState | null)[] = [null, 'idle', 'listening', 'processing', 'speaking'];

export function ConversationHeader(p: Props) {
  const demo = p.source === 'demo';
  return (
    <header className="header">
      <Link className="brand" href={HOME} aria-label="Conversation Studio, back to the home page" title="Back to the home page">
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M5 11v6M11 7v14M17 4v20M23 10v8" />
        </svg>
        <span>Conversation Studio</span>
      </Link>
      <h1>{p.title}</h1>
      <button type="button" className="demo-chip" popoverTarget="source-panel">
        {demo ? <FlaskConical size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
        {demo ? 'Demo speech' : 'Microphone'}
      </button>
      <div id="source-panel" popover="auto" className="demo-panel">
        <h2>{demo ? 'This session is simulated' : 'Listening to your microphone'}</h2>
        <p>
          {demo
            ? 'The conversation is a written script. Your microphone is off and nothing is recorded or sent.'
            : 'Your browser turns speech into text. Chrome and Edge usually send the audio to Google or Microsoft to do that. This app saves no audio.'}
        </p>
        <fieldset disabled={!p.canSwitch}>
          <legend>Speech comes from</legend>
          <div className="segmented">
            <button type="button" aria-pressed={!demo} disabled={!p.micSupported} onClick={() => p.onSource('mic')}>Microphone</button>
            <button type="button" aria-pressed={demo} onClick={() => p.onSource('demo')}>Demo script</button>
          </div>
        </fieldset>
        {!p.micSupported && <p className="panel-note">This browser has no speech recognition. Open the page in Chrome or Edge to use your microphone.</p>}
        {!p.canSwitch && <p className="panel-note">End this conversation to switch.</p>}
        {!demo && (
          <label className="field">
            Spoken language
            <select value={p.language} onChange={(e) => p.onLanguage(e.target.value)}>
              {p.languages.map(([tag, label]) => <option key={tag} value={tag}>{label}</option>)}
            </select>
          </label>
        )}
        <fieldset>
          <legend>Preview the host</legend>
          <div className="segmented">
            {STATES.map((s) => (
              <button key={s ?? 'auto'} type="button" aria-pressed={p.previewState === s} popoverTarget="source-panel" popoverTargetAction="hide" onClick={() => p.onPreviewState(s)}>
                {s ? s[0]!.toUpperCase() + s.slice(1) : 'Follow session'}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </header>
  );
}
