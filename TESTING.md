# Manual test checklist (run on a physical Android and iPhone, development build, against staging)

Tick each only after you have seen it work with the real backend.

**Auth & session**: register (with referral code) · login · wrong password error · 2FA staff login · logout · kill + reopen stays signed in · airplane-mode launch does not log out · forgot password email → link opens app → reset · expired/invalid token returns to login.
**Onboarding**: fresh install shows welcome/slides; Skip works; second launch skips onboarding; notification screen appears once after first login.
**Navigation**: every tab; back gestures/buttons; deep links `order2geda://room/<id>`, `https://<web>/app/rooms/<id>` (after hosting the association files), invite link while logged out → login → returns to invite.
**Chat**: open keyboard on small + large phones, gesture-nav and 3-button Android: composer and newest message stay visible · multiline grows to max · emoji · send photo (camera + library) · swipe to reply · long-press menu (copy/pin/delete) · background app 1 min and return: reconnects, no duplicates · kill airplane mid-send: no duplicate message after retry · draft survives leaving the room.
**Rooms/orders**: create shopping + subscription room · join public · private invite · add products with photo · checkout (Paystack test card) → result screen shows success · order timeline · refund request · shipping invoice pay.
**Push**: token appears on user (`fcmTokens` has `ExponentPushToken[...]`) · tap notification from killed/background/foreground opens the right screen · disable push in Profile → none arrive · logout removes token · re-login on another account moves token.
**Staff**: moderator: verify product, place bulk order, shipping fees save/publish; admin: refunds, payments re-verify, room cancel.

**Regression checks for the latest fixes**
- Pay for item A, then add item B and pay again: no "Duplicate" error (check server log for `dropped stray unique index` on first boot; if the error persists the message now names the clashing field).
- Start a payment, wait >15 min on Paystack, then pay: order completes (room still open) instead of showing "cancelled / room closed".
- Pay the same order twice: the paid order stays paid; admin sees a `DUPLICATE_PAYMENT` flag in Payments.
- A cancelled order only says "room closed" when its room is actually closed.
- Large amounts (wallet balance, invite code, delivery fee, confirm & pay, order cards) fully visible on a small phone and with large system font size.
- Chat: no arrow beside bubbles at rest; a short right-swipe (~1 cm) on any message starts a reply.
- Discover → "Near me now": all rooms (including subscription rooms) still listed, with nearby ones first.
- Adding a product without a photo is refused with a clear message.

**Dark mode**
- Profile → Appearance → Dark mode: every tab, sheet, form, order/payment/shipping screen, moderator/admin screen switches to dark with readable text (no dark-on-dark or white-on-white); you stay on the Profile tab after switching.
- Quit and reopen: the choice persists. "Match my phone's setting" follows the OS when you flip it in system settings.
- Keyboard, alert dialogs and the Paystack header match the chosen theme; the status-bar icons are readable on every screen (including chat).
