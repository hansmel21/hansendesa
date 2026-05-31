# Endesa Architecture Plan

## Current State

The current mobile app is a thin React Native shell:

- `App.js` loads a single `WebView`
- `liga_endesa_manager.html` contains both UI and simulation logic
- `scripts/sync-web-app.mjs` mirrors that HTML into `src/ligaEndesaHtml.js`

That means the app does not yet have a React Native screen/component architecture for the basketball systems. The simulation engine currently lives inside the HTML script.

## Recommended Fit

Do not create duplicate React Native screens yet. The current runtime is still the HTML/WebView app, so the clean migration path is:

1. Keep `liga_endesa_manager.html` as the active UI while extracting pure logic into source modules.
2. Move shared game state shapes into `src/models/`.
3. Move pure calculators and simulation steps into `src/engine/`.
4. Keep DOM rendering and modal updates inside the HTML layer until the engine is stable.
5. Add React Native `screens/` and `components/` only when the WebView UI is being replaced.

## Suggested Repository Shape

Use this as the target structure for extraction, not as an instant rewrite:

```text
src/
  models/
    Ratings.ts
    Player.ts
    Coach.ts
    Team.ts
    Game.ts
    Recruiting.ts

  engine/
    calculatePlayerRatings.ts
    calculateTeamRatings.ts
    generatePlayer.ts
    rotationEngine.ts
    scoutingEngine.ts
    recruitingEngine.ts
    gameSimulationEngine.ts
    fastSimulationEngine.ts
    weeklySimulationEngine.ts
    developmentEngine.ts
    promotionRelegationEngine.ts
```

## Extraction Order

This project should not jump straight to `screens/` because the active UI is not native screens yet. The lowest-risk order is:

1. `models/`
   Add stable interfaces and central type names first.
2. `engine/ratings + engine/player generation`
   These are already mostly pure and easy to extract from the HTML script.
3. `engine/rotation + engine/scouting + engine/recruiting`
   These sit on top of stable player/team models.
4. `engine/gameSimulation + engine/fastSimulation + engine/weeklySimulation`
   Extract after the ratings and recruiting layers are stable.
5. React Native UI migration
   Only after the engine can run without the HTML DOM.

## Phase Mapping

- Phase 1: extract current summary rating math into `calculatePlayerRatings.ts` and `calculateTeamRatings.ts`
- Phase 2: extract `buildPlayerProfile` and related helpers into `generatePlayer.ts`
- Phase 3: extract rotation helpers into `rotationEngine.ts`
- Phase 4: extract possession sim helpers into `gameSimulationEngine.ts`
- Phase 6: extract quick league sim into `fastSimulationEngine.ts`
- Phase 7: extract `simulateWeek` and standings updates into `weeklySimulationEngine.ts`
- Phase 8: extract offseason growth into `developmentEngine.ts`
- Phase 9: add promotion/relegation logic in `promotionRelegationEngine.ts`

## Important Constraint

The engine should become importable and testable without `document`, DOM nodes, or modal rendering. In the current codebase, that means any new extracted engine file should accept plain objects and return plain objects.
