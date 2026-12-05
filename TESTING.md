# Manual test checklist (run on a physical Android and iPhone, development build, against staging)

Tick each only after you have seen it work with the real backend.

**Auth & session**: register (with referral code) · login · wrong password error · 2FA staff login · logout · kill + reopen stays signed in · airplane-mode launch does not log out · forgot password email → link opens app → reset · expired/invalid token returns to login.
**Onboarding**: fresh install shows welcome/slides; Skip works; second launch skips onboarding; notification screen appears once after first login.
**Navigation**: every tab; back gestures/buttons; deep links `order2geda://room/<id>`, `https://<web>/app/rooms/<id>` (after hosting the association files), invite link while logged out → login → returns to invite.
**Chat**: open keyboard on small + large phones, gesture-nav and 3-button Android: composer and newest message stay visible · multiline grows to max · emoji · send photo (camera + library) · swipe to reply · long-press menu (copy/pin/delete) · background app 1 min and return: reconnects, no duplicates · kill airplane mid-send: no duplicate message after retry · draft survives leaving the room.
**Rooms/orders**: create shopping + subscription room · join public · private invite · add products with photo · checkout (Paystack test card) → result screen shows success · order timeline · refund request · shipping invoice pay.
**Push**: token appears on user (`fcmTokens` has `ExponentPushToken[...]`) · tap notification from killed/background/foreground opens the right screen · disable push in Profile → none arrive · logout removes token · re-login on another account moves token.
**Staff**: moderator: verify product, place bulk order, shipping fees save/publish; admin: refunds, payments re-verify, room cancel.
