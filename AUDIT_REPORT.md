# Liga Endesa Manager — Full Code & Game Audit Report

**Date:** 2026-05-31  
**Auditor:** Senior Game Developer / Simulation Systems Designer / Mobile UI/UX Designer  
**Scope:** Complete codebase inspection — simulation engines, screens, state management, navigation, and mobile UX  

---

## 1. Executive Summary

**Liga Endesa Manager** is a React Native (Expo) basketball management game targeting iOS and Android. The tech stack is React Native 0.83.6, Expo ~55, TypeScript 5.9, React 19.2, and `@react-native-async-storage/async-storage` for persistence. There is no React Navigation library — the entire routing system is a custom `useState`-based screen switcher inside `App.js`.

The project is in an **active, earnest mid-build state**. The core simulation loop — rotation → game plan → possession simulation → box score → post-game recap → advance week — is wired end-to-end and functional. The recruiting pipeline (scouting, board, offers, pursuit) is remarkably complete for this stage. The UI aesthetic is consistent, dark-mode-first, and looks native.

**Most critical problems:**

1. The post-game `Continue` button **automatically advances the week** instead of simply returning to the dashboard. Users cannot view a recap without triggering the week advance.
2. **"Slow their PG"** in the game plan accidentally triggers a pace slow-down (word "slow" matches the pace logic), making defensive focus choices pollute offensive pace.
3. The **tie-breaking** at the end of regulation is a trivial +2 random basket rather than overtime.
4. The **entire navigation system** is a 1,600-line if/else render chain in `App.js` with no transitions, no back-gesture support, and no deep linking.
5. **Player development, league news, board confidence, and season stats accumulation** are all explicitly placeholder — the week-advance pipeline calls them "not yet connected."
6. **Color constants, `FONT_MONO`, and `bottomNavItems`** are copy-pasted into every single screen file instead of being shared.
7. The **`LegacyPrototypeScreen`** (a WebView wrapping the old HTML prototype) is still accessible from every major screen via an `onOpenLegacyPrototype` callback, cluttering every prop interface in the app.

---

## 2. What Appears to Be Working Correctly

- **Possession simulation engine** (`possessionSimulationEngine.ts`) runs a full possession-by-possession model with shot selection (3PT/inside/mid/foul/turnover), make probability driven by player ratings + defensive resistance, offensive rebounds, and-one fouls, assist attribution, block tracking, and steal attribution. Logic is coherent.
- **Game plan tendencies** correctly affect shot distribution: "Pace & Space" increases `threeBias`, "Pick & Roll" increases `insideBias + assistBias`, "Aggressive" defense increases `defensiveDisruption`, "Crash glass" increases `offensiveReboundBias`. Most keywords match correctly.
- **Box score generation** correctly tracks FGM/FGA, 3PM/3PA, FTM/FTA, REB, AST, STL, BLK, TO, PF, and MIN per player. Player stats and team stats are updated atomically in the same helpers (`addMadeFieldGoal`, `addFreeThrows`, etc.), so they stay in sync.
- **`PlayerStatRow`** and `BoxScoreTable` correctly display FGM/FGA, 3PM/3PA, FTM/FTA columns per player. Box score is complete.
- **Rotation engine** (`rotationEngine.ts`) has an `autoSetBestRotation` that generates sensible minute distributions (template: 34, 30, 29, 28, 27, 22, 16, 14, 0, 0...) totaling 200. Validation warnings fire for missing positions, over-minutes, etc.
- **Team minutes total**: `allocateIntegerShares(200, slotWeights)` correctly allocates 200 total minutes across the rotation.
- **CPU weekly simulation** (`cpuWeeklySimulationEngine.ts`) generates realistic CPU team stat lines with score-consistent FG/3PT/FT breakdowns, preventing impossible stat lines (negative two-point points protected with `while` loop).
- **Schedule + standings** are generated and tracked. `standingsEngine`, `scheduleEngine`, and `seasonEngine` are all connected.
- **Save/load** via `AsyncStorage` with graceful fallback when storage is unavailable.
- **Recruiting pipeline** (board, scouting, contacts, offer drafting, offer queue, offer follow-up, decision stages) is thoroughly built and wired end-to-end into the weekly simulation pipeline.
- **Seeded RNG** (`createSeededRandom`) means the same game produces the same result given the same seed — good for reproducibility.
- **Post-game recap screen** has four tabs (Box Score, Team Stats, Notes, Highlights) and correctly uses `getPlayByPlayHighlights` to surface the most impactful plays.
- **Dashboard primary action** correctly shows "Prepare Game" before simulation and "View Recap" after completion.
- **Bottom navigation** is consistent across major screens (Dashboard, Team, Week, Scouting, League).

---

## 3. Critical Issues

---

**C-1: `continueFromPostGameRecap` Auto-Advances the Week — No User Choice**

- **File:** `App.js`, function `continueFromPostGameRecap` (lines 402–427)
- **Severity:** Critical
- **What you found:** When the user presses "Continue" on `PostGameRecapScreen`, the function checks whether the completed game matches the current week's game. If it does, it automatically calls `advanceWeek()` and persists the career before navigating to the dashboard. The user has no way to return to the dashboard to review standings, roster, or recruiting before the week advances — the single "Continue" button does everything.
- **Why it matters:** This violates the stated design intent ("Post-game action area should only show 'Continue' taking user back to dashboard"). Users who want to adjust their rotation, check the league table, or review the recap again before advancing have no way to do so. The week advances immediately and silently.
- **Recommendation:** `continueFromPostGameRecap` should simply navigate to the dashboard. The week-advance action should remain a separate, explicit button in `WeeklySummaryScreen` or `ScheduledGameDetailsScreen`.

---

**C-2: "Slow their PG" Game Plan Accidentally Slows the Pace**

- **File:** `possessionSimulationEngine.ts`, function `deriveTeamTendencies` (lines 98–100)
- **Severity:** Critical
- **What you found:** `deriveTeamTendencies` checks `text.includes('slow')` to apply `paceAdjustment -= 7`. The game plan text for the "Focus" option "Slow their PG" is stored as-is via `buildManualGamePlan` in `ScheduledGameDetailsScreen.tsx`, which sets `rotationEmphasis: focusChoice`. When the engine then scans the combined plan text (which includes the rotationEmphasis), it finds the word "slow" and triggers a -7 pace adjustment. Choosing "Slow their PG" as a defensive focus thus inadvertently makes your team play slower, even though it is a defensive tactic with no intended pace implication.
- **Why it matters:** The simulation engine is silently giving a large pace penalty for a defensive choice. Players who pick "Slow their PG" will see fewer possessions than expected. This also undermines trust in the game plan system.
- **Recommendation:** Use a more specific keyword for pace (e.g., `text.includes('slow pace')` or `text.includes('half-court')`) so it won't match a text fragment that contains the word "slow" for other reasons.

---

**C-3: "Zone" and "Switch" Defensive Plans Have Zero Effect on the Simulation**

- **File:** `possessionSimulationEngine.ts`, `deriveTeamTendencies` (lines 58–118)
- **Severity:** Critical
- **What you found:** The defensive plan choices "Zone" and "Switch" in `ScheduledGameDetailsScreen.tsx` produce no keyword match inside `deriveTeamTendencies`. Neither "zone" nor "switch" appear anywhere in the tendency logic. Selecting either of these options has the same simulation effect as making no defensive choice at all.
- **Why it matters:** Two of four defensive plan options are fully silently ignored. Players making tactical decisions are seeing no impact on simulated results from half their available choices.
- **Recommendation:** Add keyword matching for "zone" and "switch" to affect relevant tendencies (e.g., zone should reduce inside scoring chances; switch should increase perimeter defense disruption).

---

**C-4: "Force Long 2s" Focus Has Zero Effect**

- **File:** `possessionSimulationEngine.ts`, `deriveTeamTendencies`
- **Severity:** Critical
- **What you found:** The Focus option "Force long 2s" (stored in `rotationEmphasis`) contains no keyword that matches any condition in `deriveTeamTendencies`. It is completely inert.
- **Why it matters:** Three of four Focus options have no simulation impact. Only "Crash glass" and "Limit transition" have partial matches. This makes the entire Focus row in the game plan UI a non-functional cosmetic feature for most choices.
- **Recommendation:** Add keyword matching for "long 2" to reduce inside bias and foul draw bias on the defensive team.

---

**C-5: Tie-Breaking Uses an Arbitrary +2 Basket Instead of Overtime**

- **File:** `possessionSimulationEngine.ts`, lines 549–563
- **Severity:** Critical
- **What you found:** When `homeScore === awayScore` after all possessions are exhausted, the engine picks a random winner, adds 2 points to their total, creates a single play event labeled "breaks the tie late with the decisive basket," and ends the game. There is no overtime period, no additional possessions, and no dramatic tension.
- **Why it matters:** Tied games in real basketball go to overtime. This is one of the most exciting moments in a basketball game. The current behavior also produces structurally wrong box score totals (5 players' points sum to a different number than the "team score" if the tied-game basket was added after `finalizePlayerStats` was conceptually complete).
- **Recommendation:** After the main possession loop ends tied, simulate a short additional set of possessions (5-minute overtime period = ~14 additional possessions) with the same machinery. Repeat up to 3–4 overtime periods before forcing resolution.

---

**C-6: `App.js` Navigation Is a 1,600-Line If/Else Chain With No Transitions**

- **File:** `App.js`, lines 438–1621
- **Severity:** Critical
- **What you found:** All routing is implemented as a single `useState('screen')` with approximately 30 `{screen === 'xxx' ? (...) : null}` conditional renders inline in `App.js`. There are no animations, no back-gesture handling, no Android back-button support, no deep linking, and no transition effects. Navigating between screens is an instant hard-cut.
- **Why it matters:** On mobile (iOS and Android), users expect screen push/pop animations, back gestures, and hardware back-button support. The entire navigation architecture must be replaced to deliver a polished mobile experience. The current approach also creates a maintenance nightmare — every new screen requires modifying the already-massive App.js.
- **Recommendation:** Migrate to React Navigation (Stack Navigator or Native Stack Navigator). This alone would add push/pop animations, back gestures, and proper deep linking with minimal logic changes to the individual screens.

---

## 4. Medium-Priority Issues

---

**M-1: `ScheduledGameDetailsScreen` Post-Game Has Duplicate "Advance Week" Path**

- **File:** `ScheduledGameDetailsScreen.tsx`, the `postGameActionWrap` section (lines 285–296)
- **Severity:** Medium
- **What you found:** When a game is completed, `ScheduledGameDetailsScreen` shows both a "Recap" button and an "Advance" button. The "Advance" button calls `onAdvanceWeek` directly from `App.js` (`getAdvanceWeek()(careerSave)`). This is a parallel path to the intended flow of Dashboard → Prepare Game → Simulate → PostGameRecap → Continue. It also means the week can be advanced without viewing the post-game recap.
- **Why it matters:** The week can be advanced from two places (here and WeeklySummary). If advance logic or validation changes, both paths must be updated. It also creates an inconsistent post-game experience.
- **Recommendation:** Remove the "Advance" button from this screen. The post-game flow should go: Completed game visible → "Open Recap" → PostGameRecapScreen → "Continue" → dashboard.

---

**M-2: Offensive Foul Added on Turnovers at 18% Rate**

- **File:** `possessionSimulationEngine.ts`, lines 412–415
- **Severity:** Medium
- **What you found:** After every turnover, there is an 18% chance of `addFoul(offenseStats, offense.teamStats)` being called. This adds a foul to the offensive player who turned it over, which is structurally odd. Offensive fouls are a valid call, but applying them 18% of the time on every turnover — including "lostBall" turnovers — results in unrealistically high foul totals for players who turn it over frequently.
- **Why it matters:** Ball handlers will accumulate 1–3 "fouls" per game from turnovers alone, distorting individual foul counts and team foul totals.
- **Recommendation:** Remove or dramatically reduce this foul probability on turnovers. Offensive fouls should be modeled as a specific event type separate from ball-handling turnovers.

---

**M-3: `rotation` and `rotationManager` Screens Are Identical**

- **File:** `App.js`, lines 1313–1350
- **Severity:** Medium
- **What you found:** Both `screen === 'rotation'` and `screen === 'rotationManager'` render `RotationScreen` with essentially identical props. The only meaningful difference is that `rotation` links back to the roster with `setTeamHubTab('rotation')` while `rotationManager` just calls `setScreen('roster')`. No other behavioral difference exists.
- **Why it matters:** Dead duplicate code. Any bug fix or change to RotationScreen rendering must be applied in two places. This also creates confusion about when each path is used.
- **Recommendation:** Merge both into a single `rotation` screen route.

---

**M-4: `stageCareerSave` Allows Unsaved Changes to Be Lost**

- **File:** `App.js` `stageCareerSave` function (line 280–283); used in `TeamHubScreen` via `onCareerSaveChange`
- **Severity:** Medium
- **What you found:** `stageCareerSave` sets the in-memory `careerSave` state without persisting it to AsyncStorage. Several screens (TeamHubScreen, RotationScreen) call `onCareerSaveChange → stageCareerSave` for live UI updates and only persist with the explicit `onSaveRotation` callback. If a user adjusts their rotation, sees it update on screen, but navigates away without pressing "Save Rotation," all changes silently disappear.
- **Why it matters:** Data loss. Users who don't know to press "Save Rotation" will lose changes without warning.
- **Recommendation:** Either auto-persist on every change (debounced), or add a visible "unsaved changes" warning before navigation, or prompt users before leaving the rotation screen.

---

**M-5: Player Seasonal Stats Not Accumulated Into Career Save**

- **File:** `playerSeasonStatsEngine.ts` exists; not imported in `simpleGameSimulationEngine.ts` or `weeklySimulationEngine.ts`
- **Severity:** Medium
- **What you found:** `playerSeasonStatsEngine.ts` defines logic for accumulating per-player season stats, but this engine is not called during or after game simulation. `updateCareerSaveAfterGameSimulation` in `careerStore.ts` saves the game result but does not aggregate player stats into any season-long stat store. The `playerSeasonStatsEngine` is fully orphaned.
- **Why it matters:** Season stat leaders, career stat pages, and development progression feedback all depend on accumulated stats. None of this works because the stats are never rolled up.
- **Recommendation:** After each game simulation, call `playerSeasonStatsEngine` to accumulate the game's `playerStats` array into a persistent season stats record.

---

**M-6: Board Confidence, League News, and Player Development Are Hardcoded Placeholders**

- **File:** `weeklySimulationEngine.ts`, `buildWeeklyPlaceholderEvents` (lines 208–282)
- **Severity:** Medium
- **What you found:** Three key weekly feedback features return hardcoded placeholder strings:
  - `leagueNews`: `['League news will become active once weekly match simulation is connected.']`
  - `playerDevelopmentNotes`: `['No player ratings are being changed in this pass.']`
  - `boardConfidence`: `['Board confidence is being tracked, but performance evaluation will activate after real match results are connected.']`
  These strings appear directly in `WeeklySummaryScreen` and `CareerDashboardScreen` for every single week advance.
- **Why it matters:** Three of the core game-loop feedback loops (league context, player growth, job security) produce no dynamic information. The game feels static.
- **Recommendation:** Build these systems out or remove the placeholder UI entirely until they are ready. Showing static placeholder text every week actively undermines immersion.

---

**M-7: `getDefensiveResistance` Averages All Players Including Those Not on the Floor**

- **File:** `possessionSimulationEngine.ts`, `getDefensiveResistance` (lines 170–177)
- **Severity:** Medium
- **What you found:** Defensive resistance is calculated by averaging ALL players in the simulation context (up to 10), including bench players who are technically not on the floor for that specific possession. This dilutes the defensive quality of a strong starting unit or inflates it when bench players are above average.
- **Why it matters:** A team's actual on-court defensive quality depends on which 5 players are currently on the floor, not a 10-player average. This makes rotation strategy less impactful than it should be.
- **Recommendation:** Track which 5 players are "on the floor" at each possession based on simulated minutes, and compute defensive resistance only from those active players.

---

## 5. Low-Priority Cleanup

---

**L-1: Color Constants, `FONT_MONO`, and `bottomNavItems` Duplicated Across Every Screen**

- **Files:** `CareerDashboardScreen.tsx`, `ScheduledGameDetailsScreen.tsx`, `SimulateGameScreen.tsx`, `WeeklySummaryScreen.tsx`, `RotationScreen.tsx`, `PostGameRecapScreen.tsx`, and every other screen
- **Severity:** Low
- **What you found:** Every screen file declares `const C = { bg0: '#08080A', bg1: '#101013', ... }` (identical 20+ property object), `const FONT_MONO = 'monospace'`, and often the same `bottomNavItems` array. This pattern is repeated in at least 15 screen files.
- **Why it matters:** Any color change requires editing every file. Inconsistencies will creep in.
- **Recommendation:** Extract to a shared `src/theme/colors.ts`, `src/theme/typography.ts`, and `src/navigation/bottomNavItems.ts`.

---

**L-2: `getTeamMonogram` / `monogram` Defined Locally in Multiple Screens**

- **Files:** `PostGameRecapScreen.tsx` (`getTeamMonogram`), `CareerDashboardScreen.tsx` (`monogram`), `SimulateGameScreen.tsx` (`Monogram` component)
- **Severity:** Low
- **What you found:** Three different local implementations of the same "first 3 letters uppercased" function/component.
- **Recommendation:** Extract to `src/utils/formatters.ts` (or add to the existing `formatters.ts`) and share.

---

**L-3: `LegacyPrototypeScreen` Is Accessible from Every Major Screen**

- **Files:** `App.js` (28 occurrences of `onOpenLegacyPrototype`); every major screen's prop interface includes `onOpenLegacyPrototype`
- **Severity:** Low
- **What you found:** Every major screen (dashboard, roster, recruiting, player profile, game history, weekly summary, etc.) has an `onOpenLegacyPrototype` prop that opens the old HTML WebView prototype. This is a debug/development holdover.
- **Why it matters:** It clutters every prop interface. In production it would expose a raw HTML prototype to users.
- **Recommendation:** Remove all `onOpenLegacyPrototype` props and the `LegacyPrototypeScreen` entirely, or gate it behind a `__DEV__` flag.

---

**L-4: `.tmp/sim-sanity-build/` Contains a Full Mirror of the Src Directory**

- **Path:** `.tmp/sim-sanity-build/src/`
- **Severity:** Low
- **What you found:** The `.tmp/` directory contains a full compiled JavaScript copy of the entire `src/` engine and state layer (careerEngine.js, rotationEngine.js, weeklySimulationEngine.js, etc.) used by the `scripts/simulation-sanity.mjs` test script.
- **Why it matters:** These files are auto-generated (via `npm run sim:sanity`) but are committed to git, bloating the repository and creating confusion about which files are canonical source.
- **Recommendation:** Add `.tmp/` to `.gitignore`.

---

**L-5: `UI_UX/` Folder Contains a Standalone HTML Prototype Unconnected to the App**

- **Path:** `UI_UX/` (app.jsx, screens-main.jsx, screens-misc.jsx, screens-onboarding.jsx, screens-scout.jsx, screens-team.jsx, screens-week.jsx, data.js, tokens.js, tweaks-panel.jsx, ui.jsx, ios-frame.jsx, Endesa.html)
- **Severity:** Low
- **What you found:** A complete standalone React-based HTML prototype exists in the `UI_UX/` folder. This is entirely separate from the React Native app and is used by `LegacyPrototypeScreen` via the `npm run sync:html` script that bundles it into `src/ligaEndesaHtml.js`.
- **Why it matters:** The HTML prototype represents design intent that hasn't been ported to the native app. As the native app matures, this prototype should be retired. Keeping it active causes the app to bundle a large HTML string.
- **Recommendation:** Archive the UI_UX prototype once its design patterns are fully incorporated into the native screens. Remove the `sync:html` script from the standard `start`/`android`/`ios` scripts so it doesn't run on every launch.

---

**L-6: `usageEngine.ts` Appears Orphaned**

- **File:** `src/engine/usageEngine.ts`
- **Severity:** Low
- **What you found:** `usageEngine.ts` exists but no imports of it were found in any simulation or screen file during the audit.
- **Recommendation:** Verify whether this engine is used. If not, remove it or connect it to the season stats pipeline.

---

## 6. Unused or Suspicious Code

- **`src/engine/usageEngine.ts`** — not imported anywhere in the active codebase.
- **`src/engine/playerSeasonStatsEngine.ts`** — defined but not called after game simulation (`simpleGameSimulationEngine.ts` does not import it; `cpuWeeklySimulationEngine.ts` does not import it).
- **`src/engine/playerTrendEngine.ts`** — present but not seen imported in any screen or engine that drives the main game loop.
- **`src/engine/playerDiscoveryEngine.ts`** — is called inside `weeklySimulationEngine.ts` (`applyWeeklyPlayerDiscovery`), so this one is active.
- **`src/screens/TeamStatsScreen.tsx`** — exists but `screen === 'teamStats'` in `App.js` renders `TeamHubScreen` with `initialTab="stats"` instead. The standalone `TeamStatsScreen` file may be obsolete.
- **`src/screens/LineupAnalysisScreen.tsx`** — `screen === 'lineupAnalysis'` in `App.js` renders `TeamHubScreen` with `initialTab="lineup"`, not `LineupAnalysisScreen`. The standalone `LineupAnalysisScreen` file may be obsolete.
- **`src/components/LineupStrengthRow.tsx`** — imported by `LineupAnalysisScreen`; if that screen is orphaned, this component is too.
- **`src/components/LineupUnitCard.tsx`** — same as above.
- **`BOOT_PROBE_MODE = false`** in `App.js` (line 168) — debug flag left in production code. Should be removed or placed under `__DEV__`.
- **All `onOpenLegacyPrototype` prop callbacks** — as noted, these are a development scaffold polluting 30+ components/screens.
- **`.tmp/sim-sanity-build/`** — compiled test copies of all source files should not be committed.
- **`UI_UX/` folder** — bundled into production via `sync:html`, should be separated from the app build.

---

## 7. Broken or Disconnected Features

**Player Development Progression**
- `DevelopmentPreviewScreen` renders player ratings and potential but no ratings change is applied during or after week advance. `buildWeeklyPlaceholderEvents` explicitly states "No player ratings are being changed in this pass."

**Season Stats Accumulation**
- `playerSeasonStatsEngine.ts` is unconnected. No per-player season totals are ever aggregated, so any stat leaderboard, career page, or development-based rating change that would depend on season stats has no data.

**Board Confidence / Job Security**
- `jobState.jobSecurity` is stored but never updated based on results. The weekly feedback always shows the initial "Not assigned" or fixed label.

**League News**
- `buildWeeklyPlaceholderEvents` hardcodes a single placeholder string for league news every week. The weekly roundup screen shows CPU game results, but the news feed in the weekly summary is static.

**Player Trend Engine**
- `playerTrendEngine.ts` exists but appears not called from the main simulation pipeline, so trend badges shown in the UI may not update.

**`TeamStatsScreen.tsx` and `LineupAnalysisScreen.tsx`**
- Both files exist but their respective `screen` keys in `App.js` render `TeamHubScreen` instead. The standalone screen files are unreachable.

---

## 8. Basketball Simulation Realism Issues

**Tied Game Resolution (No Overtime)**
The possession engine ends a tied game with a single random basket. Real basketball has overtime. This is the most structurally incorrect basketball outcome.

**Pace Scale vs. EuroLeague Reality**
`totalPossessions = 154` means ~77 possessions per team. EuroLeague averages approximately 65–72 possessions per team per game. The engine is running about 8–15% too fast, which will cause scores to skew slightly high (90s instead of low-to-mid 80s).

**"Slow their PG" Accidentally Reduces Pace (see C-2)**
Defensive tactical focus "Slow their PG" has the same simulation effect as choosing a slow-pace offensive style, which is incorrect.

**Zone and Switch Defenses Have No Effect (see C-3)**
Two of four defensive style choices are simulation no-ops.

**Offensive Foul on 18% of Turnovers (see M-2)**
Ball handlers will over-accumulate personal fouls, causing unrealistic foul distributions.

**No Fatigue or Rest Modeling**
Players play their assigned minutes without any degradation over the course of the game. A starter playing 38 minutes performs identically in the fourth quarter as in the first.

**No Clutch Situation Modeling**
Fourth-quarter close games have no elevated drama — shot probabilities and usage weights do not adjust for game situation, score differential, or time remaining. The play-by-play priority function gives bonus priority to late Q4 events but the simulation itself doesn't model clutch pressure.

**Foul Drawing Frequency**
A player can draw fouls as a `shotType` outcome AND get and-one fouls on made baskets with 8% probability. High-usage players near the basket may generate free throw attempts at a rate exceeding even the most aggressive real-world players.

**Shot Distribution Balance**
Base weights for shot selection (threeWeight ≈ 28, insideWeight ≈ 30, midWeight ≈ 18, foulWeight ≈ 11, turnoverWeight ≈ 15) mean roughly 30% of "possessions" generate turnovers or foul trips rather than field goal attempts. This is higher than real basketball (~18–22% combined) and will suppress FGA counts.

---

## 9. Save/Load and State Management Issues

**No Save Data Version/Migration System**
`saveStore` uses JSON serialization via AsyncStorage with no schema version field. If the data model changes (e.g., new required fields added to `CareerSave`), existing saves will either fail silently or load malformed state. The `loadSaveStore` function handles errors gracefully (returns `errorMessage`) but does not attempt schema migration.

**`stageCareerSave` Without Auto-Save (see M-4)**
Changes to rotation that call `stageCareerSave` are lost on navigation away without explicit "Save Rotation" press.

**`persistCareer` Is Async, Not Awaited in Some Paths**
In `App.js`, several `onOpenRecruiting`-related callbacks fire `persistCareer` inside a `void` expression and then immediately call `openScreen()` without waiting for persistence to complete (lines 625–629, 638–641, etc.). If persistence fails, the screen opens without feedback.

**Three Separate `statusMessage` States**
`menuStatusMessage`, `contractStatusMessage`, and `careerStatusMessage` are three separate state variables. They are individually nulled/set across dozens of navigation callbacks. A single unified notification system would be less error-prone.

---

## 10. Navigation / UI Flow Issues

**No React Navigation — Custom State Machine**
`App.js` manages all routing through `useState('screen')`. Every screen renders as a conditional block. No animations, no native back gesture, no Android hardware back button support, no deep linking.

**`backReturnScreen` Is a Single Slot**
The back-navigation state (`backReturnScreen`) is a single string. This means multi-level drill-downs (e.g., League → Weekly Roundup → Recap → Player Profile) lose proper back-stack context. Pressing back from level 3 returns to whatever `backReturnScreen` was set to at the last `openScreenWithBack` call, not the correct previous screen.

**Post-Game Recap Has No Back Button**
`PostGameRecapScreen` has no back button — only a "Continue" button. Users cannot return to the dashboard or weekly hub without triggering continue. The header has no navigation control.

**`ScheduledGameDetailsScreen` Has Two Advance Paths (see M-1)**
Post-completion shows both "Recap" and "Advance" buttons, creating two divergent flows.

**Weekly Summary as "Week" Tab Destination Causes Inconsistency**
The bottom nav "Week" key navigates to `WeeklySummaryScreen`, but `onOpenScheduledGameDetails` and `onOpenSimulateGame` are separate screens that don't update the bottom nav highlight. The bottom nav "week" highlight stays active even when deep in the simulation flow.

**`lineupAnalysis` Screen Key Renders TeamHubScreen**
`screen === 'lineupAnalysis'` renders `TeamHubScreen` with `initialTab="lineup"` rather than the standalone `LineupAnalysisScreen`. The nav path is functional but misleading.

**`teamStats` Screen Key Also Renders TeamHubScreen**
Same issue: `screen === 'teamStats'` renders `TeamHubScreen` with `initialTab="stats"`, not the standalone `TeamStatsScreen`. Two standalone screen files are dead.

---

## 11. Mobile UI/UX Issues

---

**UI-1: Game Plan Chip Buttons Are Below iOS Minimum Tap Target**
- **Screen:** `ScheduledGameDetailsScreen`
- **What feels wrong:** The choice chips for Offense/Defense/Pace/Focus have `paddingVertical: 7` which yields approximately 30–34px total height, below Apple's minimum 44px.
- **Why it may not work well on iOS/Android:** Users will frequently miss taps or accidentally select adjacent chips.
- **How it could look or feel better:** Increase `paddingVertical` to at least 12px on chips, or use a segmented control pattern with larger tap areas.
- **Priority:** Critical

---

**UI-2: Post-Game Recap Has No Back Button or Header Navigation**
- **Screen:** `PostGameRecapScreen`
- **What feels wrong:** The screen has no back arrow. The only action is "Continue" which triggers week advance logic.
- **Why it may not work well on iOS/Android:** Users expect to be able to go back without triggering a major game state change. On iOS, back swipe from edge is the expected gesture, but since there's no React Navigation, no swipe-back gesture is available.
- **How it could look or feel better:** Add a back arrow (ideally back to dashboard or wherever the user came from) and keep "Continue" as a separate, clearly labeled "Advance Week" or "Return to Dashboard" button.
- **Priority:** Critical

---

**UI-3: No Screen Transition Animations**
- **Screens:** All
- **What feels wrong:** All screen changes are instant hard-cuts with no push/pop/modal animation.
- **Why it may not work well on iOS/Android:** Users lose spatial orientation between screens. On iOS in particular, push transitions are deeply ingrained as a navigation cue.
- **How it could look or feel better:** React Navigation Native Stack would add standard iOS push/pop animations with essentially zero custom code.
- **Priority:** Critical

---

**UI-4: Dashboard Scrolls Through Too Many Sections**
- **Screen:** `CareerDashboardScreen`
- **What feels wrong:** The dashboard contains: header, context strip, next game hero, last result card, top performers, recent weeks timeline, board goal, quick actions, board target — 8+ distinct content sections, many always visible even when irrelevant (e.g., "Board Target" shows even early in season).
- **Why it may not work well on iOS/Android:** Users cannot identify the primary action quickly. The screen requires significant scrolling to reach the bottom. On a phone, the most important action ("Prepare Game") is already within the first viewport — but the visual weight of the lower sections creates noise.
- **How it could look or feel better:** Collapse secondary sections ("Board Target," "Recent Weeks") behind a "See More" row. Show no more than 3–4 sections above the fold.
- **Priority:** Medium

---

**UI-5: SimulateGameScreen Play-by-Play Feed Can Get Very Long Without a Height Limit**
- **Screen:** `SimulateGameScreen`
- **What feels wrong:** The `feedCard` contains all visible play events rendered as a list inside `AppShell` (presumably a ScrollView). After a full game simulation (~150+ play events), the feed becomes extremely long and no fixed-height scroll container limits it.
- **Why it may not work well on iOS/Android:** The full feed renders all at once when `done` is true, which could cause a large layout pass and janky scrolling.
- **How it could look or feel better:** Use a `FlatList` or cap the visible feed at the last 20–30 events, with a "Show full play-by-play" option in PostGameRecapScreen's Highlights tab.
- **Priority:** Medium

---

**UI-6: Recruiting Screen Has Multiple Sub-Screens With Redundant Navigation**
- **Screens:** `RecruitingScreen`, `RecruitingBoardScreen`, `RecruitingPursuitScreen`, `RecruitingOfferQueueScreen`, `RecruitingOffersScreen`
- **What feels wrong:** The recruiting area has 5 distinct screens (plus `RecruitProfileScreen` and `RecruitingOfferDraftScreen`), each accessible from the others and from the dashboard. The cross-linking between them creates a web of navigation that is difficult to follow on mobile.
- **Why it may not work well on iOS/Android:** Users lose track of where they are in the recruiting flow. The concept of "back" is ambiguous — going back could mean the previous screen, the recruiting hub, or the dashboard.
- **How it could look or feel better:** Consider a tab-based structure within a single "Recruiting" screen: Board | Pursuit | Offers | Queue. Deep dives (recruit profile, offer draft) push onto a stack.
- **Priority:** Medium

---

**UI-7: `PlayerStatRow` Font Size (12px) Is Small on High-Density Screens**
- **Screen:** `PostGameRecapScreen` (Box Score tab)
- **What feels wrong:** `PlayerStatRow` renders player names at 12px and stat values at 12px within a horizontally scrolling table.
- **Why it may not work well on iOS/Android:** On a standard 6-inch phone screen, 12px system font in a dense table can be difficult to read, especially for players with long names.
- **How it could look or feel better:** Increase name font to 13px minimum, stat cells to 13px. Abbreviate long player names to "F. Lastname" format if they overflow 124px.
- **Priority:** Low

---

**UI-8: Hardcoded `paddingTop: 54` in Dashboard Header Does Not Use Safe Area Insets**
- **Screen:** `CareerDashboardScreen`
- **What feels wrong:** `styles.header` has `paddingTop: 54` hardcoded. This is an approximation of the iOS status bar + Dynamic Island clearance.
- **Why it may not work well on iOS/Android:** On different iPhone models (iPhone SE, iPhone 15 Pro Max, older non-notch phones) and on Android devices, `paddingTop: 54` will be wrong. On some devices content will overlap the status bar; on others there will be excessive space.
- **How it could look or feel better:** Use `useSafeAreaInsets` from `react-native-safe-area-context` (already implied by the Expo setup) to set `paddingTop` dynamically.
- **Priority:** Medium

---

**UI-9: ScheduledGameDetailsScreen Focus Chips May Overflow on Narrow Screens**
- **Screen:** `ScheduledGameDetailsScreen`
- **What feels wrong:** The Focus row contains four chips: "Slow their PG," "Crash glass," "Force long 2s," "Limit transition." At 12px font with `paddingHorizontal: 11`, these chips are 110–130px wide each. Four chips do not fit on a 375px screen in a single row and will `flexWrap`.
- **Why it may not work well on iOS/Android:** The wrap produces a jagged two-row layout that looks inconsistent compared to other choice rows (Pace has 3 clean chips, Offense has 4 medium chips). On a 375px device, exactly which chips wrap depends on font scaling settings.
- **How it could look or feel better:** Use a 2×2 grid layout for the Focus row, or shorten the chip labels ("Their PG," "Crash Glass," "Long 2s," "Slow Pace").
- **Priority:** Low

---

**UI-10: No Loading State Between Simulation Triggered and Results Ready**
- **Screen:** `SimulateGameScreen`
- **What feels wrong:** While `isPreparing` is true (simulation running in background), the screen only shows `primaryControlText = 'Preparing...'` inside the button. The rest of the UI doesn't indicate loading state.
- **Why it may not work well on iOS/Android:** Users may think the button tap didn't register and press again.
- **How it could look or feel better:** Add a subtle activity indicator or pulse animation to the scoreboard area while preparing. Disable the "Skip Final" button during preparation (currently only the main button is disabled).
- **Priority:** Low

---

## 12. Mobile Design Improvement Ideas

**Replace Custom Navigation With React Navigation Native Stack**
The single highest-leverage change. One library migration adds: push/pop animations, back swipe gestures, Android hardware back support, deep linking, and proper navigation history. Every other UI improvement builds on this foundation.

**Introduce a Persistent Bottom Sheet for "Advance Week"**
After game completion, rather than burying "Advance Week" in different screens, consider a persistent sticky bar at the bottom of the screen when the week is ready to advance (game completed, rotation set). Tap to expand and confirm. This pattern is common in sports management apps.

**Add Team Color Accents to Scoreboard Elements**
The current dashboard uses `selectedTeam.primaryColor` for the team monogram background but it's not extended to the score, record display, or hero card border. Adding a subtle team-colored top border or accent line to the hero card would improve team identity.

**Box Score as a Swipeable Table With Pinned Player Names**
The horizontal scroll box score is the correct approach, but the player name column should be sticky/pinned on the left while stats scroll right — a common pattern in sports apps. Currently the entire table scrolls including names.

**Post-Game Recap Visual Hierarchy**
The current recap uses 4 tabs (Box Score, Team Stats, Notes, Highlights). For mobile, consider: large final score hero → key stats row (3–4 numbers) → leading player stat line → full box score collapsed behind "Full Box Score" toggle. This surfaces the most exciting information immediately.

**Rotation Screen as a Drag-and-Drop Interface**
The current rotation screen (based on partial reading) uses `RotationSlotCard` components. Consider adding drag-to-reorder so players can reorder their rotation intuitively. React Native has `react-native-draggable-flatlist` for this.

**Weekly Hub as a Checklist, Not a Feed**
`WeeklySummaryScreen` currently presents data in multiple sections. Reframe it as a numbered checklist: (1) ✅ Rotation set, (2) ✅ Game plan saved, (3) ✅ Game simulated, (4) → Advance Week. This makes the week flow feel intentional and progressive.

**Haptic Feedback on Key Actions**
Adding `HapticFeedback` on game simulation start, score updates, and game completion would dramatically improve the "feel" of the simulation experience on iOS.

---

## 13. Recommended Fix Order

1. **[Critical] Fix `continueFromPostGameRecap` to return to dashboard only** — decoupling recap viewing from week advance is the most important UX fix. (App.js, ~10 lines)

2. **[Critical] Fix "Slow their PG" keyword collision** — change the pace condition from `text.includes('slow')` to a more specific term so defensive focus choices don't contaminate pace calculations. (possessionSimulationEngine.ts, 1 line)

3. **[Critical] Implement Zone and Switch defensive effects** — add keyword handling for "zone" and "switch" in `deriveTeamTendencies`. (possessionSimulationEngine.ts, ~10 lines)

4. **[Critical] Implement "Force long 2s" effect** — add keyword handling. (possessionSimulationEngine.ts, ~5 lines)

5. **[Critical] Replace trivial tie resolution with overtime possessions** — add an OT possession loop after the main game loop ends tied. (possessionSimulationEngine.ts, ~20 lines)

6. **[Critical] Migrate navigation to React Navigation** — replace the 1,600-line App.js conditional chain with a Stack Navigator. This is the largest single investment but unlocks all mobile-feel improvements.

7. **[Medium] Remove "Advance Week" from `ScheduledGameDetailsScreen` post-game** — single-path the post-game flow. (ScheduledGameDetailsScreen.tsx, ~10 lines)

8. **[Medium] Increase game plan chip tap targets to 44px** — `paddingVertical: 7` → 13px minimum. (ScheduledGameDetailsScreen.tsx, 1 line)

9. **[Medium] Connect `playerSeasonStatsEngine` to game result** — call it in `simpleGameSimulationEngine.ts` and `cpuWeeklySimulationEngine.ts` after each game result. This unlocks stats-based features throughout the app.

10. **[Medium] Fix offensive foul probability on turnovers** — reduce 18% to 2–4% or remove entirely. (possessionSimulationEngine.ts, 1 line)

11. **[Medium] Extract shared theme constants** — create `src/theme/colors.ts` and `src/theme/typography.ts`, replace all duplicated `C` and `FONT_MONO` declarations.

12. **[Medium] Replace hardcoded `paddingTop: 54` with `useSafeAreaInsets`** in `CareerDashboardScreen` and all other screens that hardcode top padding.

13. **[Medium] Add unsaved changes warning on Rotation screen** — alert if user navigates away after changes without saving.

14. **[Low] Remove or gate `LegacyPrototypeScreen`** behind `__DEV__` and strip `onOpenLegacyPrototype` from all prop interfaces.

15. **[Low] Merge `rotation` and `rotationManager` screen routes** — remove the duplicate.

16. **[Low] Add `.tmp/` to `.gitignore`** and remove it from the repository.

17. **[Low] Audit and remove or connect orphaned engines** — `usageEngine.ts`, `playerTrendEngine.ts`.

18. **[Low] Implement player development progression** — wire `playerDevelopmentPreviewEngine` into the weekly advance pipeline so ratings actually change.

19. **[Low] Implement board confidence tracking** — update `jobState.jobSecurity` based on results vs. board expectations after each week advance.

20. **[Low] Reduce total possessions from ~154 to ~140** to bring simulated scores closer to EuroLeague realistic range (75–88 points per team).

---

*End of Audit Report*
