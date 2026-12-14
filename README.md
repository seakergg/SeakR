# SeakR

SeakR is a modular web application ecosystem with a GitHub Pages/PWA frontend and a Capacitor-based Android package. It brings FoodSeak, Seakk, the SeakR account center, chat, social features, communities, recipe sharing, gaming, and AI tools together.

## Web application

The GitHub Pages workflow publishes the contents of the `site/` directory. The main modules include:

- FoodSeak — food discovery and search.
- Seakk — the standalone chess application, available at `/seakk/`.
- SeakR account center — account and provider connections at `/connect/`.
- Chat and social features — private messaging and the social feed.
- Communities — community membership, invitations, and role administration.
- Recipe sharing — share recipes with other SeakR users.
- Gaming — Seakk party results and player statistics connected to SeakR profiles.
- SeakR AI — private AI chat and related tools.

Set **Settings → Pages → Source** to **GitHub Actions** to publish the website.

## Automated builds

Every push to `main` runs the web checks and, when the relevant jobs succeed, builds the Android, Windows, and macOS packages.

The workflow can produce:

- Android debug APK; a Play Store AAB is available only when signing secrets are configured.
- Windows installer (NSIS).
- macOS universal DMG for Intel and Apple Silicon.
- iOS Simulator package.

Successful builds on `main` also create a preview GitHub Release named `snapshot-<commit>` and attach the available packages. Versioned releases can be triggered with a `v*` tag.

These are development builds. They are not automatically signed by the Microsoft Store or Apple App Store. macOS Gatekeeper warnings may appear until a Developer ID signing certificate and notarization are configured.

## Android signing

The debug APK is intended for development and cannot be uploaded to the Play Console as a production release. To build a signed Android App Bundle, configure these repository Actions secrets:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Never commit a keystore or signing credentials to the repository.

## Seakk and OAuth

The Seakk web application and its Lichess PKCE flow remain under `site/seakk/`. Android handles the Seakk OAuth return URI `hu.seakk.app://oauth` separately from the SeakR application URI.

The SeakR account center uses Supabase Auth with PKCE for provider sign-in and account linking. The client includes Google, GitHub, Discord, Microsoft, and Apple provider flows, but each provider still requires its own OAuth application and configuration in the Supabase Dashboard. The client does not contain provider client secrets.

For the SeakR account center, allow the following redirect URL in Supabase Authentication → URL Configuration:

`https://seakergg.github.io/SeakR/connect/`

The provider callback URL is:

`https://byjgizbdkatasysihsgv.supabase.co/auth/v1/callback`

Only the public Supabase anon/publishable key may be included in client-side configuration. Never expose a `service_role` key, OAuth client secret, or other private credential in frontend code.

## FoodSeak search

FoodSeak can display Google's embedded search experience. Google may restrict embedded results at any time. A stable, first-party results page requires a supported search API and a server-side integration.

## SeakR account, chat, and communities

The account center supports provider sign-in, linked identity management, and browser push subscription management. The private chat and community features use the configured Supabase Auth project.

Database migrations are located in `supabase/migrations/`. Review and apply the required migrations in the Supabase SQL Editor before enabling the corresponding features. Row-level security policies restrict private messages to their participants and community actions to authorized roles.

Community owners can assign or revoke admin and moderator roles. Invitations, invitation responses, and membership role changes can appear in the shared Social notification feed.

## SeakR AI

The `/ai/` area provides the AI conversation interface. Server-side SeakR AI and cloud-assisted 3D scan correction use each user's own OpenAI API key. The key is stored per user in Supabase Vault and accessed only by authenticated server-side Edge Functions. It must never be embedded in public client code.

Local WebGPU and Ollama modes do not use an OpenAI API key.

## Web Push notifications

The account center manages browser push subscriptions per device. Subscription records are protected by row-level security. The `seakr-push` Edge Function handles subscription, unsubscription, test notifications, and delivery.

VAPID private keys and webhook credentials belong in Supabase Vault. Never commit them to the repository or expose them to the browser. Push notifications require HTTPS and a supported browser. On iOS, install the web app to the Home Screen before enabling web push.

## Development and validation

Install the Node.js dependencies and run the project checks:

```sh
npm install
node scripts/check-inline-js.mjs
```

The GitHub Actions workflow performs the platform builds. A successful repository commit alone does not mean that an Android, Windows, or macOS package has passed a device-level test.

## Legal

- [Terms of Service](TERMS_OF_SERVICE.md)
- [Privacy Policy](PRIVACY_POLICY.md)
