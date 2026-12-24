# Live Conversation Studio

React, TypeScript, Vite and three.js. Independent of the film tools in the parent folder.

    npm run dev        # http://localhost:5199
    npm test           # state and engine tests
    npm run build      # typecheck and production build

Two sources, switched from the button at the top right:

- **Microphone** (default where supported): real transcription through the browser's Web Speech API.
  Chrome and Edge work best and usually send audio to their own speech service. It cannot tell
  voices apart, so select the person who is talking.
- **Demo script**: a written conversation. The microphone is never opened.

There are no AI replies or summaries yet.

## Extending it

- `src/engine/types.ts` is the seam. `src/engine/speechEngine.ts` does the microphone. For another
  speech service, speaker identification or AI, implement `ConversationEngine` and create it in `src/App.tsx`.
- Engines emit events (`partial`, `final`, `speaker`, `assistant`, `presence`, `problem`). `src/state/reducer.ts`
  turns them into interface state. Components never import an engine.
- To attach a photo to a moment, dispatch `media/link` with the media id and segment id.
- `src/components/PostcardOutline.tsx` marks where the generated summary goes.
- To replace the avatar, return the `AvatarScene` interface from `src/avatar/createAvatarScene.ts`.
- Sample people, lines and pictures live in `src/data/`.
