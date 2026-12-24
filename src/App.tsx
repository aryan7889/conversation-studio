import { useCallback, useEffect, useRef, useState } from 'react';
import { AIAvatar } from './components/AIAvatar';
import { ConversationControls } from './components/ConversationControls';
import { ConversationHeader, type Source } from './components/ConversationHeader';
import { LiveTranscription } from './components/LiveTranscription';
import { MediaPreviewModal } from './components/MediaPreviewModal';
import { Modal } from './components/Modal';
import { ParticipantsPanel } from './components/ParticipantsPanel';
import { PostcardOutline } from './components/PostcardOutline';
import { SharedMediaGallery } from './components/SharedMediaGallery';
import { initialConversation, mockScript } from './data/mockConversation';
import { LANGUAGES, micConversation } from './data/micConversation';
import { createMockEngine, speechLevel } from './engine/mockEngine';
import { browserRecognition, createSpeechEngine } from './engine/speechEngine';
import { useConversation } from './hooks/useConversation';
import { useRecordingClock } from './hooks/useRecordingClock';
import { navigate, setLeaveGuard } from './router';
import type { AssistantState } from './state/types';

const SpeechRecognition = browserRecognition();

function savedLanguage(): string {
  const wanted = localStorage.getItem('studio.language') ?? navigator.language;
  return LANGUAGES.find(([tag]) => tag === wanted)?.[0] ?? 'en-IN';
}

export function App() {
  const [source, setSource] = useState<Source>(SpeechRecognition ? 'mic' : 'demo');
  // A new source is a new conversation, so it gets fresh state.
  return <Studio key={source} source={source} onSource={setSource} />;
}

function Studio({ source, onSource }: { source: Source; onSource(source: Source): void }) {
  const [language, setLanguage] = useState(savedLanguage);
  const [talkerId, setTalkerId] = useState('you');
  const [engine] = useState(() =>
    source === 'mic' && SpeechRecognition
      ? createSpeechEngine({ language, speakerId: talkerId, createRecognition: () => new SpeechRecognition() })
      : createMockEngine(mockScript),
  );
  const { state, actions } = useConversation(engine, source === 'mic' ? micConversation : initialConversation);
  const getElapsed = useRecordingClock(state.status);
  const [preview, setPreview] = useState<AssistantState | null>(null);
  // A previewed "speaking" host needs a voice to move to.
  const previewRef = useRef(preview);
  previewRef.current = preview;
  const avatarLevel = useCallback(
    () => (previewRef.current === 'speaking' ? speechLevel(performance.now()) : engine.getLevel()),
    [engine],
  );
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [openMediaId, setOpenMediaId] = useState<string | null>(null);
  // The transcript lives only on this screen, so ask before leaving it.
  const [leavingTo, setLeavingTo] = useState<string | null>(null);
  const hasConversation = state.status !== 'ready';
  useEffect(() => {
    if (!hasConversation) return;
    setLeaveGuard((to) => { setLeavingTo(to); return false; });
    return () => setLeaveGuard(null);
  }, [hasConversation]);

  const changeLanguage = (tag: string) => {
    localStorage.setItem('studio.language', tag);
    setLanguage(tag);
    engine.setLanguage?.(tag);
  };
  const pickTalker = (id: string) => {
    setTalkerId(id);
    engine.setSpeaker?.(id);
  };
  const reset = () => {
    pickTalker('you');
    actions.reset();
  };

  const upload = (files: File[]) => {
    const recording = state.status !== 'ready';
    actions.addMedia(files.map((f) => ({
      id: crypto.randomUUID(),
      url: URL.createObjectURL(f),
      name: f.name,
      addedAtMs: recording ? getElapsed() : null,
      segmentId: null,
    })));
  };

  const goToSegment = (id: string) => {
    setOpenMediaId(null);
    const line = document.getElementById(`segment-${id}`);
    line?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    line?.animate([{ backgroundColor: 'rgb(255 122 61 / .22)' }, { backgroundColor: 'transparent' }], { duration: 1800, easing: 'ease-out' });
  };

  return (
    <div className="studio" data-status={state.status}>
      <ConversationHeader
        title={state.title}
        source={source} micSupported={!!SpeechRecognition}
        canSwitch={state.status === 'ready' || state.status === 'ended'} onSource={onSource}
        language={language} languages={LANGUAGES} onLanguage={changeLanguage}
        previewState={preview} onPreviewState={setPreview}
      />
      <main>
        <div className="stage">
          <AIAvatar state={preview ?? state.assistant} getLevel={avatarLevel} />
          <LiveTranscription
            state={state}
            simulated={engine.simulated}
            getLevel={engine.getLevel}
            onEdit={actions.editSegment}
            onOpenMedia={setOpenMediaId}
            epilogue={state.status === 'ended' && <PostcardOutline state={state} durationMs={getElapsed()} />}
          />
        </div>
        <div className="deck" data-gallery={galleryOpen}>
          <ConversationControls
            status={state.status} muted={state.muted} getElapsed={getElapsed}
            onStart={actions.start} onPause={actions.pause} onResume={actions.resume}
            onToggleMute={actions.toggleMute} onEnd={actions.end} onReset={reset}
          />
          <ParticipantsPanel
            participants={state.participants} activeSpeakerId={state.activeSpeakerId}
            sessionLive={state.status === 'live'} getLevel={engine.getLevel} onAdd={actions.addParticipant}
            talkerId={talkerId} onPickTalker={engine.setSpeaker && pickTalker}
          />
          <SharedMediaGallery
            items={state.media} expanded={galleryOpen} onToggle={() => setGalleryOpen((v) => !v)}
            onUpload={upload} onRemove={actions.removeMedia} onRestore={(m) => actions.addMedia([m])} onOpen={setOpenMediaId}
          />
        </div>
      </main>
      {openMediaId && (
        <MediaPreviewModal
          items={state.media} openId={openMediaId} segments={state.segments}
          onOpen={setOpenMediaId} onClose={() => setOpenMediaId(null)}
          onRemove={actions.removeMedia} onGoToSegment={goToSegment}
        />
      )}
      {leavingTo && (
        <Modal label="Leave this conversation?" className="narrow" onClose={() => setLeavingTo(null)}>
          <h2>Leave this conversation?</h2>
          <p>Recording stops, and the transcript and shared media on this screen are lost.</p>
          <div className="modal-actions">
            <button type="button" className="btn" autoFocus onClick={() => setLeavingTo(null)}>Stay here</button>
            <button type="button" className="btn danger" onClick={() => { setLeaveGuard(null); navigate(leavingTo); }}>Leave</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
