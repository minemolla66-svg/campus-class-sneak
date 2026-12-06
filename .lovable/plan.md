# স্যারের কাছে ধরা পড়লে আবার শুরু + নিজের চোখে দেখা (ফার্স্ট-পারসন)

## ১. ধরা পড়লে লেভেল আবার শুরু
এখন ধরা পড়লে কান-ধরে-ওঠবস বা মায়ের ফোনের শাস্তি হয়, তারপর শেষ চেকপয়েন্ট থেকে আবার খেলা চলে। নতুন নিয়ম:
- স্যার (বা দারোয়ান) ধরলেই পর্দায় "ধরা পড়েছ!" দেখাবে, সাথে "আবার শুরু" বোতাম।
- বোতাম চাপলে লেভেল একদম প্রথম থেকে শুরু হবে: রাফি বেঞ্চে, ব্যাগ আগের জায়গায়, দরজা বন্ধ, সন্দেহ শূন্য।
- শাস্তির ধাপ (ওঠবস, মায়ের ফোন) আর মাঝের চেকপয়েন্ট বাদ যাবে।
- কতবার ধরা পড়েছে সেটা লেভেল শেষের হিসাবে দেখাবে।

## ২. নিজের চোখে দেখা (ফার্স্ট-পারসন)
- ক্যামেরা রাফির চোখের উচ্চতায় (প্রায় ১.৫ মি) থাকবে, নিজের শরীর দেখা যাবে না।
- জয়স্টিক/WASD দিয়ে যেদিকে তাকিয়ে আছ সেদিকে হাঁটা।
- স্ক্রিনে আঙুল টেনে (বা মাউস টেনে) ডানে-বামে ও ওপরে-নিচে তাকানো; ওপর-নিচ সীমিত।
- হাঁটার সময় হালকা মাথা দোলা; নিচু হলে চোখ নিচে নামবে।
- জুম (দুই আঙুল/মাউস হুইল) বাদ যাবে, কারণ ফার্স্ট-পারসনে দরকার নেই।
- পর্দার মাঝে ছোট বিন্দু, যাতে বোঝা যায় কোন দরজা/ব্যাগে তাকিয়ে আছ।

## যাচাই
- স্যারের সামনে গিয়ে ধরা পড়া → "আবার শুরু" → সব কিছু প্রথম অবস্থায় ফিরেছে কিনা।
- কম্পিউটার ও ফোন-আকারে ফার্স্ট-পারসন দৃশ্য, হাঁটা ও তাকানো।

## Technical details
- `src/game/sim/game.ts`: on catch set `mode = "failed"` with reason; add `restartLevel()` that rebuilds the level state from level data (reset flags, phase, NPCs, suspicion, player pos/yaw); stop using punishment/call/checkpoint restore. Keep `stats.catches`.
- `suspicion.ts`: `caughtOutcome` no longer used for flow; update rules tests (caught → failed, restart resets state).
- `game-hud.tsx`: failed overlay with "আবার শুরু" button calling `restartLevel()`.
- `game-scene.tsx`: replace chase camera with first-person: camera at player pos + eye height, yaw = `BunkGame.cameraYaw`, new `cameraPitch` clamped ±60°; hide player mesh; remove auto-align and zoom; drag sets yaw/pitch; `cameraMovement` already camera-relative so movement follows view.
- AGENTS.md: replace chase-camera rule with first-person rule.
- Memory: record "caught = full level restart" and "first-person view" as user preferences.
