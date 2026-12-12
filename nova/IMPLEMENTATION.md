# NOVA preview implementation

A first runnable browser prototype lives at `site/nova/index.html`.

## Included
- Isolated NOVA page; existing SeakR AI routes and files are untouched.
- Local conversation history, rename/delete, and settings stored in browser localStorage.
- Provider switch: browser-local WebLLM (WebGPU), OpenAI API, or an OpenAI-compatible endpoint (including Ollama/LM Studio when configured for browser CORS).
- Model loading progress and visible errors.
- No credentials are embedded in repository files.

## Important prototype limitations
- The OpenAI key is stored in this browser's localStorage when saved. This is acceptable only for a personal development preview on a trusted device; it is not production-grade secret storage. Do not use this on a shared device.
- The compatible endpoint must be reachable from the browser and allow CORS.
- Local WebGPU model download and inference depend on browser support, GPU memory, and device capability. Mobile support is not guaranteed.
- No voice, background listening, headset gesture activation, native Android actions, cloud sync, or desktop-native tools are implemented yet.
- This is a standalone preview page, not yet an Android installable release and not integrated into SeakR AI.

## Open locally
Serve the repository's `site` directory using the project's normal static hosting/build flow, then open `/nova/`. A secure context (HTTPS or localhost) is required for WebGPU in supported browsers.
