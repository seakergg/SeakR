# NOVA AI

NOVA is the planned standalone, cross-platform personal assistant that will later be integrated into SeakR AI as an optional experience.

## Product goals
- Android first (initial target: Motorola Moto G15), with a responsive web/PWA client and desktop packaging.
- Hungarian-first voice and text interaction.
- Pluggable hosted and local model providers; no mandatory single-vendor subscription.
- Web search through explicit, attributable search providers.
- User-controlled long-term memory with inspect, export, and delete controls.
- Android capabilities exposed through a permission-aware native bridge.
- Bluetooth headset audio through standard Android audio routing; headset button/gesture activation only where the device and Android expose it.
- Task planning with visible steps, cancellation, and confirmation for consequential actions.

## Platform strategy
The existing SeakR repository already has a web application, Capacitor Android packaging, and Electron desktop packaging. NOVA is being developed in an isolated `nova/` workspace first. Once its core contracts and tests are stable, a thin SeakR AI integration will embed or link to the same NOVA experience without duplicating its core.

## Delivery phases
1. Architecture and security contracts.
2. Conversation core, provider abstraction, streaming, settings, and memory.
3. Search provider and citation-aware answers.
4. Android native bridge: app launch, selected system intents, notifications only with user permission, and accessibility-based actions only when explicitly enabled and appropriate.
5. Voice input/output and Bluetooth headset compatibility.
6. Desktop capabilities and packaging.
7. Automated tests, device testing, documentation, and SeakR AI integration.

## Honest capability boundaries
No application can have literally unlimited access to every device or service. Android, desktop operating systems, app sandboxes, provider APIs, network availability, and hardware impose real limits. NOVA must report unavailable capabilities truthfully, request permissions at the point of need, and never claim an action succeeded unless it received confirmation.

NOVA will not bypass device security, silently collect private data, expose credentials, or perform destructive, financial, account-security, or message-sending actions without appropriate user confirmation.

## Current status
This branch establishes the standalone workspace and product/security contracts. It is not yet a completed assistant or installable release.
