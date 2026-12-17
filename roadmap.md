# Class Bunk remaining-work delivery

## Larger neighborhood and easier controls

- [ ] Replace the campaign's sprawling city backdrop with one bounded neighborhood and enlarge level one's reachable streets.
- [ ] Enlarge crouch and seat controls, remove the visible V button, and verify touch input and neighborhood boundaries.

## Saved campaign and Google sign-in

- [x] Resume the saved unlocked campaign level instead of always restarting level one.
- [x] Verify level-one completion persistence in tests and restored level two on repeated browser reloads.
- [ ] Add Google sign-in and account-owned progress after the player's profile-data choice is answered.

## Automatic graphics and sports request

- [x] Stabilize automatic low/medium/high graphics; verify slow-frame handling and cooldown in tests and the preview.
- [x] Add a playable full 3v3 football match with dribbling, passing, opponents, goalkeepers and mobile controls.
- [x] Add two innings of city cricket with batting, bowling and proper chase results, without changing campaign rules.
- [x] Verify both separate grounds, match controls, rules and completion; save and publish.

## Vehicle analytics request

- [ ] Track boarding, exiting, braking and bell/horn use by vehicle type in existing actions.
- [ ] Validate the four event schemas, action tests and browser controls; save and publish.

## Active delivery

- [x] Replace repeated punishment with instant checkpoint recovery and a safe recovery window; centralize forgiving teacher timing.
- [ ] Put the collectible bag within reach, default to correct eye-level camera movement, and preserve progress on recovery.
- [ ] Expand all five campaign classrooms, add connected extra classrooms, working second exits, extra benches/bags and a six-metre outer road.
- [ ] Complete city chunk streaming, connected roads, meaningful landmarks, building collision and accessible city interactions.
- [x] Add usable road vehicles, camera switching, braking and a bell/horn without crowding phone controls.
- [ ] Verify campaign interactions and return journeys, city travel, desktop/phone rendering, tests and strict lint; save and publish.

Historical checklist below predates the merged GitHub work; current delivery verification supersedes it.

## Walking controls fix

- [x] Show the joystick at every screen size without overlapping the suspicion meter.
- [x] Reduce bench collision depth so Rafi can leave his starting seat and walk along the row.
- [x] Verify mouse and simulated-touch joystick movement at 1008×863 and 390×844; pass lint and 27 movement/story tests.

- [x] Replace the blank home screen with a playable 3D school scene.
- [x] Connect movement, hiding, patrols, excuses, interactions and checkpoints.
- [x] Connect highlight cricket, return-to-class, punishment and rewards.
- [x] Add prototype configurations for the first five levels and sequential level selection.
- [x] Verify mobile/desktop rendering, the level-one interaction/match/return flow, rules and strict lint.

## Verification limits

The browser flow uses dev teleport and fixed timing to verify interactions and rewards, not a full-duration playthrough. Level duration values are design targets only; ten-minute gameplay length has not been demonstrated. Levels 2–5 reuse the first map and need their dedicated layouts and full special events. Real-device input, performance and game feel require device playtesting. Audio is not implemented. The first-five configurations are prototypes, not a claim that the full attached plan is finished.

## Later releases in plan v3

The attached plan schedules levels 6–20 and online multiplayer as subsequent chapter releases. They are not presented as playable in this first preview.
## New feedback (open)

- [x] Make the classroom bag visible, collectible and clear in purpose (locked door now says to take the bag).
- [x] Replace fixed minute labels with honest step progress.
- [ ] Seated start at the bench with the teacher turning to check (requested, not built yet).

## Current request (open)

- [ ] Replace generic character stand-ins with animated human models; add a visible opening classroom door and framed windows.
- [ ] Improve movement/collision physics and reduce 3D load for phones; validate gameplay and rendering on desktop and a phone-sized viewport.

## Requested next (open)

- [ ] Give levels 2–5 their own maps, objectives and obstacles with real tasks and no idle padding (currently they reuse the Level 1 map).
- [ ] Realistic human characters — waiting on a licensed realistic .glb from the user; no free CC0 realistic people were available.
- [x] Steadier third-person camera behind Rafi; drag to turn.
- [x] Joystick with dead zone, walk/run by push distance, shown on all touch screens.
- [x] Leafier procedural trees in place of the blocky ones.

## Camera zoom

- [x] Pinch (two fingers) or mouse wheel zooms the chase camera closer or farther.
- [ ] Car hood view — the game has no drivable cars yet.

## Football request

- [x] Add playable football on the field with a ball, goals, scoring and game controls.
- [x] Verify football rules, field interaction and existing vehicle analytics; save and publish.
