# Order2Geda Mobile (React Native + Expo)

A native Android/iOS app for the existing Order2Geda platform. It talks to the **existing backend** (same REST API, same Socket.IO server, same Paystack/Cloudinary flows). It is not a WebView wrapper.

> **Honest status:** this project was written without the ability to install dependencies, run Metro, or open an emulator/device. Every file was syntax-checked and every import/route cross-checked, but it has **not been compiled or run**. Expect a short first-run shake-out (see "First run" and `TESTING.md`). Nothing in it is mocked: every screen calls the real API.

## What's in the box

| Area | Implementation |
|---|---|
| Navigation | Expo Router: onboarding stack → auth stack → bottom tabs (Home, Discover, My rooms, Orders, Profile) → stack screens (room chat, order, payment, wallet…) + modals (create room, checkout) |
| Onboarding | Welcome → 4 animated slides (Reanimated, Skip/Continue/progress) → Register. Completion stored in AsyncStorage; returning users go straight to login/home. Notification permission is requested **after sign-in, with an explanation screen first** |
| Auth | Register, login (+ 2FA code step), forgot/reset password, email verification, logout. JWT kept in **SecureStore**; a 401 clears the session; a network failure at launch does *not* log you out |
| Chat | Socket.IO (one shared authenticated socket), inverted `FlatList`, keyboard-safe composer (iOS `KeyboardAvoidingView`, Android `adjustResize`), multiline input, image attachments (camera/library → compressed → signed Cloudinary upload), swipe-to-reply, pin/delete/copy, typing + presence, load-earlier, drafts persisted per room, duplicate-send protection (single in-flight send; lost-ack check against the server before retry) |
| Shopping rooms | Discover (filters, location, pagination), create room wizard (shopping + subscription), join/private invite links, product list (add/edit/delete, photos), checkout via Paystack, delivery-fee shares |
| Subscription rooms | Funding card, member payments, Make Payment (full/part), moderator purchase status |
| Payments | Paystack hosted checkout in an in-app WebView; the app intercepts the return URL, then verifies with `POST /orders/payments/verify` (same polling as the website). Orders, shipping invoices, subscription contributions all supported |
| Orders | List/filter, tracking timeline, refund request, shipping invoice + pay |
| Account | Profile photo, personal info, delivery address, location (GPS assist), notification prefs (+ OS permission state), password change, wallet, referrals, help/FAQ/contact, legal pages |
| Moderator tools | Assigned rooms, product verification, bulk order, status flow, announcements, shipping-fee manager (save drafts / publish / fulfilment), earnings, 2FA |
| Admin tools | Dashboard + analytics, users, rooms (close/cancel/shipping/assign), refunds (+ logged bank reveal), payments re-verify, moderators/invites, compensation + rules, commission, wallets, announcements, subscriptions, delivery verification, catalogue toggles + FX rate, 2FA |
| Push | Expo push token → `POST /me/push-token`; token refresh listener; permission re-check on app foreground; tap → deep link (cold start, background, foreground); removed on logout |
| Native touches | Haptics, pull-to-refresh, skeletons, offline banner (NetInfo), React Query tied to app focus + connectivity, offline cache of public lists, native share, clipboard, camera/library permissions requested only when used |

## Backend changes (`../backend-changes/`, also as `backend-changes.patch`)

Copy these files over the same paths in your backend repo. The web app is unaffected.

1. `src/services/notify.js`: tokens beginning `ExponentPushToken[` go through Expo's push API; all other tokens still go through FCM as before. The notification `data` now includes `{ kind, id, path }` so the app opens the right screen. Dead tokens are pruned.
2. `src/routes/me.js`: `POST /me/push-token` validates input and moves a token off any *other* account; new additive `POST /me/push-token/remove` (called on logout).
3. `src/services/orderService.js` (`markPaid`): fixes the false **"payment arrived after the room closed"** on rooms that are still open.
   - *Cause:* an order whose 15-minute payment hold expired (or that the member backed out of) is marked cancelled; if the payment then arrived, every such case was reported as "after the room closed", even with the room open.
   - *Now:* if the room is open and the order's items are untouched, the payment **revives and completes** the order. A second payment for an order that is already paid no longer cancels the paid order; only the extra payment is flagged `DUPLICATE_PAYMENT` for an admin refund. "Room closed" is only stated when the room really is closed; other cases say the order had already been cancelled.
4. `src/app.js`: the generic "Duplicate" error now logs and returns which field clashed (`detail`).
5. `src/server.js`: on startup, drops stray **unique** indexes on `orders`/`products`/`payments` that older versions may have left in your database (only `orderReference` and `providerReference` stay unique). A leftover unique index on (room, customer) is the usual reason a member's *second* order in a room fails with "Duplicate" after they have already paid once. Dropped indexes are logged.

Optional env var on the server: `EXPO_ACCESS_TOKEN` (only if you enable "enhanced push security" in your Expo account). No secret ever ships in the app.

Not changed (and why): CORS/Socket.IO origin checks only apply when a browser sends an `Origin` header; native clients don't, so they work as-is. Chat messages do not trigger push on the existing backend; add that server-side later if you want it.

## First run

```bash
cd mobile
npm install
npx expo install --check        # lets Expo pin any patch-level versions for SDK 52
cp .env.example .env            # set EXPO_PUBLIC_API_URL etc. (use your LAN IP on a real phone)
npx eas init                    # creates the EAS project; put its id in EXPO_PUBLIC_EAS_PROJECT_ID
npm run typecheck
npx expo start                  # use a development build (see below); Expo Go cannot receive remote push
```

Push notifications need a **development build or release build** on a **physical device**:
```bash
npx eas build -p android --profile development   # or ios
```
- **Android push**: add an FCM V1 service-account key in Expo (`eas credentials`) and `google-services.json` per Expo's "Push notifications setup" guide.
- **iOS push**: Apple Developer account; EAS manages the APNs key.

## Environments & builds

Set per-profile variables with `eas env:create` (or `eas.json` `env`). Production/staging builds **refuse to start** if `EXPO_PUBLIC_API_URL` is missing, not https, or points at localhost/LAN, so a dev URL cannot ship by accident.

```bash
npm run build:apk   # internal APK (staging)
npm run build:aab   # Play Store bundle (production)
npm run build:ios   # App Store build (production)
```
Bundle ids: `com.order2geda.app` (production), `.staging`, `.dev` suffixes otherwise.

## Deep links

Custom scheme `order2geda://` works immediately. For https links from emails (`/app/rooms/…`, `/invite/…`, `/reset-password/…`, `/verify-email/…`) host the two files in `docs/hosting/` on your **web domain** (`/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`, served as JSON) after filling in your signing fingerprint / Apple Team ID. Incoming web paths are translated to native routes in `src/lib/linking.ts`.

## Project layout

```
app/            Expo Router screens (file = route)
src/components  UI kit, RoomCard, chat row, room panels, product sheet, pay panels, admin screens
src/lib         api, auth, storage (SecureStore), socket/realtime, notifications, uploads, linking, query cache
src/hooks       keyboard, network, location, brand/catalogue
src/theme       design tokens (mirror the website's tailwind palette)
src/content     FAQ + policy text copied from the website
docs/hosting    deep-link association file templates
```

## Known gaps (stated plainly)

- Not compiled/run here (see top). Run `npm run typecheck` and `TESTING.md` first.
- Admin catalogue: the app can toggle active/verified flags and update the FX rate; creating new stores/services/plans (with logos) is left to the web console.
- Chat attachments are images only, because the backend only accepts Cloudinary image URLs.
- Payments are verified via the same verify endpoint as the website; the Paystack webhook remains the safety net if the app is closed mid-payment.
- Dark mode: **Profile → Appearance** has a *Dark mode* switch and a *Match my phone's setting* switch (choice is saved on the device; default is light). The whole app re-themes; the chat screen keeps its dark-green look in both themes. Changing `userInterfaceStyle` in `app.config.ts` needs a **new native build** (not just a JS reload) to take effect.
