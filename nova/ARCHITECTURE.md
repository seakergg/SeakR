# NOVA AI architecture

## High-level components

- **Client shell:** responsive conversation UI, settings, task timeline, memory manager, and connection status.
- **Assistant runtime:** conversation orchestration, context assembly, tool registry, cancellation, and structured action results.
- **Model adapters:** common interface for hosted APIs and local runtimes. Provider credentials remain in platform secure storage or a trusted server-side secret store; never commit secrets.
- **Search adapter:** query execution, source extraction, freshness metadata, and citations.
- **Memory service:** explicit user-approved facts/preferences, scoped retrieval, retention controls, export, and deletion.
- **Tool broker:** typed capability registry with per-tool permission checks, confirmation policy, audit trail, and timeouts.
- **Platform bridges:** Android first; desktop adapters follow. Unsupported capabilities return a structured unsupported result.
- **Voice pipeline:** speech recognition, turn-taking, text-to-speech, audio focus, and Bluetooth route awareness.

## Core action contract

Every tool invocation must carry:
- a stable tool name and version;
- validated, bounded arguments;
- required permission identifiers;
- whether confirmation is required;
- a cancellation signal;
- a structured result with `success`, `failed`, `cancelled`, or `unsupported` status.

The assistant must not infer success from issuing a command. It must wait for the bridge/provider result and explain failures in plain language.

## Permission tiers

1. **Read-only:** public web search, app capability discovery, and user-selected files.
2. **Reversible actions:** opening an app, creating a draft, or changing a reversible preference.
3. **Consequential actions:** sending messages, publishing content, deleting data, purchases, account changes, and security-sensitive settings. These require clear, just-in-time confirmation.
4. **Unavailable/prohibited:** bypassing OS security boundaries, covert surveillance, credential theft, or disabling protections.

## Android and Redmi Buds 8 Lite

The headset is treated as a standard Bluetooth audio device. NOVA should use Android audio routing rather than depending on Xiaomi-only APIs. Microphone and speaker support are expected through standard Bluetooth profiles, subject to the connected route and Android version. A headset tap can launch NOVA only if the earbud firmware, Xiaomi settings, Android assistant integration, and installed app allow it; this must be verified on the actual device. Background microphone listening is not assumed and must not be promised.

## Voice input
The browser preview uses feature-detected Web Speech API recognition with `hu-HU`, started only by an explicit microphone-button press. It writes recognized/interim text into the composer and never submits it automatically. Recognition is stopped before sending. Unsupported browsers expose a disabled control. This is foreground dictation only; browser support, microphone permission prompts, and Bluetooth microphone routing vary by device. Native Android speech recognition should be implemented through the existing Capacitor speech-recognition dependency in a packaged app, with explicit runtime permission handling and a visible foreground session. Never imply that browser dictation provides background listening or guaranteed headset-tap activation.

## Desktop
Use the existing repository's desktop packaging as a delivery path where possible. Desktop-specific capabilities are separate adapters and must be permission-gated; the browser/PWA client remains a fallback.

## Integration into SeakR AI
The final integration should be thin:
- reuse NOVA conversation/runtime packages;
- provide a SeakR authentication adapter;
- keep per-user memory and provider credentials isolated;
- offer NOVA as an optional mode inside `/ai/`;
- preserve the existing SeakR AI until the new mode passes tests;
- use a feature flag and retain a rollback path.

## Test requirements
Unit-test provider normalization, prompt/context assembly, memory access control, tool argument validation, confirmation gates, cancellation, and truthful error reporting. Add Android instrumentation/manual tests for audio routing, headset controls, permissions, background/foreground transitions, and supported device actions. Build checks do not substitute for real hardware testing.
