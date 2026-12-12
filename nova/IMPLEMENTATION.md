# NOVA preview implementation

A first runnable browser prototype lives at `site/nova/index.html`.

## Included
- Isolated NOVA page; existing SeakR AI routes and files are untouched.
- Local conversation history, rename/delete, and settings stored in browser localStorage.
- JSON conversation export and validated JSON import. Imports are size/count bounded, accept only user/assistant messages, assign fresh IDs, and merge without replacing existing history.
- Provider switch: browser-local WebLLM (WebGPU), OpenAI API, or an OpenAI-compatible endpoint (including Ollama/LM Studio when configured for browser CORS).
- Model loading progress and visible errors.
- No credentials are embedded in repository files.

## Important prototype limitations
- Provider credentials are held only in page memory for the current session; they are excluded from localStorage and conversation exports. Clearing the key or closing/reloading the page ends that in-memory session.
- The compatible endpoint must be reachable from the browser and allow CORS. HTTPS is required for remote endpoints; plain HTTP is accepted only for localhost/loopback development endpoints.
- Remote requests have a 90-second timeout and report timeout/API errors in the UI.
- Active remote requests can be cancelled with the Stop control; cancellation is shown separately from provider failures. Local WebLLM inference is not presented as cancellable because the current runtime adapter does not expose a reliable abort contract.
- Changing the local model ID causes the WebLLM engine to unload the previous model (when supported by the runtime) and load the selected model instead of silently reusing the old engine.
- Local WebGPU model download and inference depend on browser support, GPU memory, and device capability. Mobile support is not guaranteed.
- Explicit Hungarian voice dictation is available through the browser Web Speech API when supported: the user starts it with the microphone button, recognized text is inserted into the composer, and sending remains a separate user action. Dictation is stopped before a message is sent.
- Browser speech recognition support and microphone permission behavior vary by browser, operating system, and secure-context requirements. Unsupported browsers show a disabled control; this is not an always-listening feature and does not provide background activation or guaranteed earbud-tap activation.
- Native Android speech-recognition integration, background listening, headset gesture activation, native Android actions, cloud sync, and desktop-native tools are not implemented yet.
- This is a standalone preview page, not yet an Android installable release and not integrated into SeakR AI.

## Open locally
Serve the repository's `site` directory using the project's normal static hosting/build flow, then open `/nova/`. A secure context (HTTPS or localhost) is required for WebGPU in supported browsers.
