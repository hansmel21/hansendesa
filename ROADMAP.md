# Liga Endesa Manager — Master Roadmap
Last updated: May 31, 2026 — Audit fixes (Layers A–D), asset plan added, roadmap expanded with season loop, relegation, secondary league, trades, scouting rework

---

## CURRENT NATIVE APP STATUS
- [x] The app no longer opens directly into the WebView by default. It now uses a native React Native / Expo flow first, while preserving the legacy prototype as a fallback.
- [x] Native app flow now includes:
  - Main Menu
  - New Coach flow
  - Coach scheme preferences
  - Contract offers
  - CareerSave creation
  - Continue / load save
  - Career Dashboard
  - Team Roster
  - Rotation
  - Lineup Analysis
  - Weekly Hub / Checklist
  - Prepare Game
  - Simulate Game
  - Post Game Recap
  - Box Scores
  - Weekly Advance
  - CPU primary league results
  - League Table
  - Weekly Roundup
  - Game History
  - Team Stats
  - Player Profile
  - Recent Form
  - Development Preview
  - Recruiting Hub
  - Recruit Pool
  - Scouting Fog of War
  - Watchlist
  - Recruiting Board
  - Scout More progression
  - Recruiting Contact
  - Recruiting Pursuit
  - Offer Queue
  - Draft Offers
  - Non-binding Sent Offers
  - Offer Follow-Up
  - Decision Staging
  - Decision Response
  - Legacy Prototype fallback
- [x] Native selected-team box scores, season stats, player profiles, recent form, and lineup analysis are live
- [x] Primary-league CPU weekly simulation, league table foundation, weekly roundup, and selected-team game history are live
- [x] Native recruiting still does **not** allow commitments, signings, or roster additions

---

## UI/UX STATUS
- [x] The app received a compact Campus Dynasty-style UI tightening pass
- [x] Tightened screens:
  - CareerDashboardScreen
  - WeeklySummaryScreen
  - ScheduledGameDetailsScreen
  - TeamRosterScreen
  - RotationScreen
  - RecruitingScreen
  - RecruitProfileScreen
- [x] New reusable UI components:
  - AppShell
  - ScreenHeader
  - SectionCard
  - ActionGrid
  - ActionTile
  - BottomNav
  - StatusPill
  - PrimaryActionButton
  - EmptyStateCard
- [x] Current UI direction:
  - compact
  - dark sports-management style
  - tighter cards
  - slim rows
  - next-game flow near the top
  - less admin-dashboard feeling
  - closer to Campus Dynasty
- [x] UI/UX pass (May 22, 2026) — matched screens to UI_UX reference folder:
  - CareerDashboardScreen: context strip reduced, next-game hero enlarged, and misplaced dashboard utility actions removed
  - WeeklySummaryScreen: kept as the secondary weekly checklist while the primary Week tab now opens Prepare Game
  - ScheduledGameDetailsScreen: redesigned as Prepare For Game with matchup bars, wired plan chips, and save-plan continuation
  - SimulateGameScreen added as a separate Week step between Prepare Game and Post Game Recap
  - TeamRosterScreen / TeamStatsScreen / LineupAnalysisScreen routing now consolidates into TeamHubScreen (4 tabs: Roster / Rotation / Lineups / Stats)
  - RotationScreen now sits behind the Squad rotation tab as a deeper editor instead of a parallel top-level destination
  - PlayerProfileScreen: OVR card + rating bars + season averages + game log + development
  - RecruitingScreen: rebuilt as a Scout Hub + Discovered flow with UI_UX-style metrics, manage rows, pipeline rows, and latest report
  - RecruitingBoardScreen / RecruitingPursuitScreen / RecruitingOfferQueueScreen / RecruitingOffersScreen / RecruitingOfferDraftScreen / RecruitProfileScreen: rebuilt on shared UI_UX recruiting chrome while preserving native board, pursuit, queue, decision, and draft logic
  - LeagueTableScreen / GameHistoryScreen / WeeklyRoundupScreen / DevelopmentPreviewScreen: restyled to the UI_UX misc-screen layout language
  - Bottom nav redesigned with icons closer to the UI_UX reference set
  - NewCoachScreen and CoachPreferencesScreen redesigned
  - ContractOffersScreen redesigned (tap-to-select inline offer cards)
- [x] UI/UX pass (May 31, 2026):
  - Team tab simplified to Roster / Rotation / Stats / Development
  - Rotation controls moved to the top of the deeper rotation editor
  - Rotation minutes now use hold-and-drag sliders with the 200-minute team cap enforced
  - Rotation player swaps now use selected, swap-target, and swapped confirmation styling
  - Rotation status warnings now open from a clickable status pill modal instead of a separate warnings box
  - Actionable dashboard/rotation status pills now open a shared details modal with next-step guidance
  - Status pills were restyled with stronger badge styling, dot indicators, borders, and click affordance
  - Shared status details modal added for actionable pills that explain what needs to be done next
  - Animated segmented tabs added for Game Recap, Team Hub, and Recruiting Hub so active indicators slide smoothly
  - Saved game-plan focus can now surface in post-game key factors when its effect shows in the result
  - Dashboard context cards and shared mobile text controls were increased for phone readability
  - Dashboard six-month trend hover detail now reports billed, collected, and net earnings
  - League, Game History, and Weekly Roundup navigation now support full bottom-nav routing and return-aware back behavior

---

## VISUAL ASSETS — PLAN

### Player Portraits
- Stylized silhouette portraits, no facial features — only hair shape, hair color, and skin tone variation
- ~12 portrait variants covering enough visual variety for any 13-man roster to feel distinct
- Variants to cover: short hair, medium hair, long hair, bald, buzz cut, curly, afro, high top — across 2–3 skin tone bases
- Format: **SVG** (scalable at all sizes, color properties can be parameterized per player)
- Asset location: `assets/players/portrait_01.svg` through `portrait_12.svg`
- Hook: `Player.avatar` field changes from initials string (`"CG"`) to portrait key (`"portrait_03"`)
- Fallback: if asset missing, render current initials monogram
- Used in: Player Profile (large), Team Hub roster rows (small), Rotation cards (small), Recruit Profile (large), Recruiting list (small)

### Coach Portrait
- Same stylized silhouette approach — suit/jacket instead of jersey
- 3–5 variants (different hair styles, suit color)
- Format: **SVG**
- Asset location: `assets/coaches/coach_01.svg` through `coach_05.svg`
- Hook: `Coach` model gets optional `portrait?: string` field
- Used in: Weekly Summary board confidence section, New Coach screen, Coach preferences screen

### Team Logos (~28 total)
- 18 primary league + ~10 secondary league team crests
- Format: **PNG @3x** (team logos tend to be complex — PNG avoids SVG rendering issues with gradients/shadows)
- Asset location: `assets/teams/{teamId}.png` (e.g., `team_barcelona.png`)
- Hook: `getTeamLogoSource(teamId)` util — falls back to colored monogram
- Used in: Dashboard header, League Table, Weekly Summary, Scheduled Game, Simulate Game, Post-Game Recap, Game History, Weekly Roundup

### App Icon
- 1024×1024 PNG — Expo auto-generates all platform sizes from this
- Asset location: `assets/app/icon.png`
- Android adaptive icon foreground layer: 1024×1024 PNG (background color already set to `#07090F` in app.json)
- Format: **PNG**

### Splash Screen
- 1284×2778 PNG (iPhone 14 Pro Max resolution — Expo scales down)
- Dark background (#08080A), centered logo mark
- Asset location: `assets/app/splash.png`
- Format: **PNG**

### League Badge
- Liga Endesa style badge/trophy mark — used in League Table header and season standings
- Format: **SVG** (single color/outlined, scales perfectly at any badge size)
- Asset location: `assets/app/league_badge.svg`

### Court Illustration
- Top-down or isometric basketball court — used as background/framing in Simulate Game screen
- Format: **SVG** (line-based court diagram scales perfectly)
- Asset location: `assets/app/court.svg`

---

## REMAINING UI CLEANUP
- [ ] Remaining cleanup is now mostly polish, not layout rewiring:
  - Board Targets deeper interaction and visual hierarchy
  - Continue converting actionable status pills to the shared details-modal pattern where a next step exists
  - Apply animated segmented tabs to any newly added tab groups
  - SaveSlotScreen / MainMenuScreen visual parity checks against UI_UX onboarding references
  - Final asset/icon swap once production icon art is available

---

## KNOWN ISSUES / NEXT FIXES
- [x] Dashboard now shows the next game as the main primary action
- [x] Roster rows (in TeamHubScreen) tap correctly into PlayerProfileScreen
- [x] Native scheduled game simulation is now wired through Prepare Game -> Simulate Game -> Post Game Recap
- [x] Improve RotationScreen interaction with top controls, slider minutes, cleaner status warnings, and styled player swapping
- [x] League tab back/menu navigation no longer traps the user inside League, Roundup, or Game History
- [x] Animated tab indicator added to recap/team/recruiting tab groups
- [x] Game-plan choices are confirmed to affect possession simulation; Crash Glass increases offensive rebound tendency while still respecting ratings and matchup context
- [ ] Work in more depth on Board Targets: target prioritization, target state clarity, card hierarchy, and follow-up actions
- [ ] Keep Open Legacy Prototype working
- [ ] Continue testing save/load across all screens
- [x] SimulateGameScreen: separate simulate tab experience (scoreboard + play-by-play feed)

---

## SCOUTING REWORK (PRIORITY)
- [ ] **Current state:** recruiting system is too direct-offer/contact-heavy — users can immediately target and contact players without any discovery phase. This breaks immersion and removes strategy.
- [ ] **Target state:** full scout-driven fog of war. Players are unknown until a scout finds them. Offer flow only unlocks after sufficient scouting confidence.
- [ ] Rework phases:
  1. Rebuild scout assignment engine — scouts work over multiple weeks, gradually revealing player attributes
  2. Discovery phase: only Name + Position visible at first; OVR/ratings reveal progressively
  3. Board system: players only appear on recruiting board after being discovered
  4. Contact/offer unlocks only after scouting confidence crosses a threshold (e.g., 60%)
  5. Full scouting report (all ratings visible) requires high confidence or a scout specialist
  6. Regional scouting assignments (Spain, Europe, South America, etc.) — scouts find players in assigned regions only
  7. CPU teams also scout — creates competition for top players
- [ ] Current direct-offer UI screens remain but are gated behind discovery state
- [ ] Scouting rework is a prerequisite for the trade system and secondary league player pool

## RECRUITING DIRECTION CORRECTION
- [ ] The current recruiting system became too direct-offer/contact-heavy. Long-term recruiting should be rebuilt around scouts and assignments.
- [ ] Intended long-term recruiting loop:
  1. Hire scout / agent
  2. Assign scout to region, league, or player type
  3. Scout works over multiple weeks
  4. Scout gradually discovers players
  5. Reports start vague
  6. Scout More improves confidence
  7. User adds discovered players to board
  8. Later, user can pursue / sign players depending on player type and rules
- [ ] Future scout-related systems:
  - ScoutsScreen
  - ScoutAssignmentsScreen
  - ScoutingHubScreen
  - DiscoveredPlayersScreen
  - PlayerScoutingReportScreen
- [ ] Scout / agent ratings should include:
  - Offense scouting
  - Defense scouting
  - Efficiency
  - Potential evaluation
  - Consistency
  - Influence
  - Regional knowledge
  - Discovery ability
- [ ] Scout badges can include:
  - Sweet Talker
  - Scoring Machine
  - Defensive Specialist
  - Potential Finder
  - International Scout
  - Relationship Builder
  - Hidden Gem Hunter
  - Youth Specialist
  - Veteran Eye
- [ ] Scouting assignment types should include:
  - Youth prospects
  - Professional players
  - Specific position
  - Specific archetype
  - Hidden gems
  - High-potential players
  - Immediate contributors
- [ ] Regions / leagues should include:
  - Spain Primary League
  - Spain Secondary League, future
  - Europe
  - South America
  - North America
  - Africa
  - Asia
  - Youth academies
  - International tournaments

---

## WHAT NOT TO DO YET
- [ ] Do not remove the WebView yet
- [ ] Do not delete legacy prototype files yet
- [ ] Do not implement final recruiting commitments yet
- [ ] Do not add recruits to roster yet
- [ ] Do not implement CPU recruiting yet
- [ ] Do not implement promotion / relegation yet
- [ ] Do not implement detailed possession-by-possession simulation yet
- [ ] Do not build the full live visual simulation screen yet
- [ ] Do not add fatigue, injuries, morale, or chemistry yet
- [ ] Do not reveal exact hidden recruit ratings

---

## RECOMMENDED NEXT STEPS
1. Step 1: Manual emulator test of core loop
   - Dashboard
   - Weekly Hub
   - Scheduled Game
   - Simulate Game
   - Recap
   - Advance Week
   - League Table
   - Weekly Roundup
   - Roster
   - Rotation
   - Lineup Analysis
   - Recruiting
   - Recruit Profile
   - Scout More
   - Watchlist
   - Offer flow
2. Step 2: Fix any bugs found during manual test
3. Step 3: Validate every rewired tab against live save/load data in emulator
4. Step 4: Correct recruiting direction toward scout assignment / discovery system
5. Step 5: Add scout / agent models and Scouting Hub foundation
6. Step 6: Add scout assignments and gradual discovery
7. Step 7: Refine Board Targets in more depth before expanding pursuit, offers, and signing
8. Step 8: Later, connect discovered players to board, pursuit, offers, and signing

---

## VERIFICATION
- [x] `npx tsc --noEmit` passed (May 31, 2026 — post rotation polish, status modal, animated tabs, and league navigation fixes)
- [x] `npx tsc --noEmit` passed (May 22, 2026 — post dashboard / squad / week / recruiting UI_UX pass)
- [x] `npx expo export --platform android --no-bytecode` passed (May 22, 2026 — post dashboard / squad / week / recruiting UI_UX pass)

---

## PROMPT COVERAGE — MAY 20, 2026
- [x] Part 5 foundation added: internal detailed player ratings for offense, defense, physical, and mental attributes
- [x] Team players now expose visible summary ratings: Overall, Offense, Defense, Athleticism, Potential
- [x] Scouted players now use fog of war with estimated summary ratings, ranges, letter grades, and scouting confidence
- [x] Scouting confidence now factors scout efficiency, consistency, specialization, visit count, player competition, player age, and controlled randomness
- [x] Part 7 foundation added: overall, offense, defense, and athleticism ratings now use position-based weights instead of simple averaging
- [x] Part 8 foundation added: players now support primary position, optional secondary position, primary archetype, and optional secondary archetype
- [x] Part 9 foundation added: player generation now uses position templates, archetype modifiers, talent tiers, random variance, potential, work ethic, consistency, and development age cap
- [x] Part 10 foundation added: hidden development age cap now ranges from 20 to 32 and end-of-season development uses potential, work ethic, age, development cap, performance, minutes, and coach development rating
- [x] Part 11 foundation added: teams now have coach ratings for offense, defense, development, recruiting, discipline, rotation management, and motivation
- [x] Part 12 foundation added: user-team games now run through a hybrid possession engine with scheme-based action selection and action-specific rating matchups
- [x] Part 13 foundation added: defensive simulation now blends direct matchup, help defense, scheme pressure, rim protection, coach defense, and randomness for misses, steals, blocks, fouls, and turnovers
- [x] Part 14-15 foundation added: offensive and defensive scheme catalog expanded and now affects pace, shot mix, usage concentration, pressure, turnover risk, rebounding emphasis, fast breaks, and foul risk
- [x] Part 16 foundation added: auto-rotation now scores players by overall, position fit, offense, defense, scheme fit, stamina, role, and coach rotation profile for a 200-minute game plan
- [x] Part 17 foundation added: detailed simulation now writes live player and team box-score stats from possession outcomes
- [x] Part 18-20 foundation added: weekly league simulation, fast CPU-vs-CPU sim, standings updates, weekly summary modal, and medium-randomness upset logic
- [x] Part 21 foundation added: recruiting now uses interest and closing logic driven by playing time, prestige, coach, winning, development, location, money/value, relationship, fit, pro path, and scheme fit
- [x] Part 22-23 planning artifacts added: TypeScript model interfaces and architecture migration plan now live under `src/models` and `src/ARCHITECTURE_PLAN.md`
- [x] Stamina exists as a player rating
- [ ] Fatigue system intentionally deferred
- [ ] Injury system intentionally deferred
- [ ] Chemistry system intentionally deferred

---

## NATIVE CAREER MIGRATION STATUS — MAY 20, 2026
- [x] Continue now reloads the latest native `CareerSave` and routes into the native career dashboard
- [x] Native Career Dashboard, Team Roster, Rotation, Weekly Summary, and Scheduled Game Details screens are live while the legacy WebView fallback remains intact
- [x] Selected team resolution now reads from the active `CareerSave` instead of hardcoding a club
- [x] Weekly context now persists a deterministic upcoming opponent preview inside `CareerSave.state.weeklyContext`
- [x] Native matchup comparison and projected game plan layers are live for the selected team's scheduled game
- [x] Selected projected game plans can now be saved into `CareerSave.state.weeklyContext.selectedGamePlan`
- [x] Minimal native quick game simulation now produces and persists a final score for the selected team's scheduled game
- [x] Completed native quick-sim results now reload through Continue and surface in Weekly Summary and Scheduled Game Details
- [x] Native weekly CPU simulation now creates primary-league results for the rest of the week
- [x] Native League Table and Weekly League Roundup are live from saved completed games
- [x] Native selected-team post-game recap now shows saved box scores
- [x] Continue reloads recruiting, offer, decision-stage, and decision-response state from saved `CareerSave`
- [x] Focused bug-fix pass completed for:
  - removing Barcelona-specific native contract gating
  - safer week-advance validation
  - origin-aware recruiting back navigation
  - safer persistence of auto-generated missing rotations
- [x] UI/UX cleanup pass completed for the main native testing flow using reusable shell/header/section/tile components

---

## SEASON & SIMULATION
- [x] Wire "Simulate Week" button in Dashboard (was working, got deactivated)
- [x] Week counter in header updates every time we simulate
- [x] 38-week season cycle (34 regular season + 4 playoffs)
- [ ] Signing period: last 5 weeks of season (weeks 34–38)
- [x] Dashboard shows list of games played each week (click → modal with stats)
- [x] Game stats modal structure (basic box score + team totals)
- [ ] Game data stored per season, wiped at season end
- [ ] Season reset: keep only team records + player stats from previous season
- [x] Dashboard notification when agent finishes scouting mission and is available

---

## RECRUITING — AGENTS
- [ ] 8 agents generated at season start (persistent all season, same 8)
- [ ] When hired: removed from pool (7→6→5 etc.)
- [ ] Can fire agents mid-contract, see remaining pool
- [ ] Agent contracts: 4 years (but can be fired early)
- [ ] Agent badge logic: Sniper, Sweet Talker, Closer, Player's Agent, Connections, Negotiator, Scoring Machine, Defensive Eye, Diamond Hunter, Talent Whisperer, Late Bloomer Specialist, Workaholic, Multi-Tasker, Film Junkie, Data Analyst, Gambler, Safe Hands, Instinctive
- [x] Agent stat effects wired to scouting and recruiting outcomes (OFF/DEF affects player types found, EFF affects speed/accuracy, POT affects hidden gem discovery, CON affects reliability, INF affects relationships/closing)

---

## RECRUITING — SCOUTING & REPORTS
- [x] Scouting missions: 1–5 weeks (depends on agent Efficiency stat)
- [x] Players appear gradually (not all week 1 — agent finds them progressively)
- [x] Stats shown as ranges: "Rating: 75–85" — range narrows each week
- [ ] Always visible from week 1: Name, League, Position
- [x] Progressive discovery: Overall Rating, Offense, Defense, Athleticism, Potential
- [x] Letter-grade scouting output supported alongside ranges
- [x] Scouting confidence shown on player reports
- [x] High-Offense agent finds more scorers; High-Defense agent finds more defenders
- [ ] Once agent reassigned: discovery stops, keeps current data
- [ ] Reports tab organized by league (only scouted leagues appear)
- [ ] Per-player progress bar (visual only, no text) showing scouting progress
- [ ] Multiple teams interested shown on player cards (not all players — mostly high-value ones)
- [ ] Players persist in reports until signed or season resets
- [ ] Reports reset after signing period each season

---

## RECRUITING — SIGNING & NEGOTIATIONS
- [ ] Signing period: last 5 weeks of season only
- [x] Interest bar per player (passive — shows likelihood of signing)
- [x] Factors affecting interest: minutes chance, team record, coach prestige
- [x] Influence system affects recruit relationship and close chance
- [ ] Starter likelihood calculation: compare player rating to current team starters
- [ ] Competition: other teams scouting and interested in same players
- [ ] Team performance affect on player interest
- [x] Non-binding offer foundation is live: draft -> prepared -> sent -> review -> follow-up -> decision stage -> decision response
- [ ] Actual recruit commitments remain intentionally deferred
- [ ] Actual sign/decline roster outcomes remain intentionally deferred
- [ ] Signed players → Roster immediately
- [ ] Signed player linked to agent who found them (shown in agent profile)
- [ ] Youth players stay in Youth Reports as "Signed" until signing period ends, then move to Youth Academy
- [ ] Regular signed players stay in Reports as "Signed" until signing period ends

---

## RECRUITING — CONTRACTS & BUDGET
- [ ] Player salary determination system (rating-based — what each player is worth)
- [ ] Budget validation: prevent hiring/signing over budget
- [ ] Contract management phase after signing period: who to keep, extend, release
- [ ] Budgeting logic: who to bring back, extensions, salary negotiations
- [ ] Agent costs auto-deduct from budget (already partially done)

---

## YOUTH ACADEMY
- [ ] Youth players (ages 10–15) signed → go to Youth Academy tab
- [ ] Separate youth negotiation phase
- [ ] Training categories: Physical, Technical, Tactical, Mental (specifics TBD)
- [ ] Customizable training focus per player
- [ ] Player development logic (how stats improve over time)
- [ ] Youth progression to senior roster when ready

---

## PLAYER SYSTEM
- [x] Detailed player ratings foundation (offense, defense, physical, mental)
- [x] Roster players expose visible summary ratings (OVR, OFF, DEF, ATH, POT)
- [x] Scouted players expose estimated summary ratings through fog of war
- [x] Roster stats: PPG, APG, RPG and season stat tracking
- [x] Player archetypes (position-specific playstyles)
- [x] Primary and secondary position support
- [x] Primary and secondary archetype support
- [x] Position-weighted overall calculation
- [ ] Position performance modifiers (penalty/bonus for playing out of position)
- [x] End-of-season player development progression foundation
- [x] Hidden development age cap influences growth window
- [x] Age, performance, minutes, work ethic, and coach development all influence growth chance
- [x] Best system foundation per player profile (via position template + archetype generation)
- [x] Player generation stores development age cap for future growth systems
- [ ] Fatigue system
- [ ] Injury system
- [ ] Chemistry system

---

## STRATEGY & SCHEMES
- [x] Scheme matchup foundation (offense vs defense effectiveness in possession sim)
- [ ] Coach preferred strategy boost (if coach preference matches selected scheme)
- [x] Coach stats affecting scheme effectiveness
- [x] Game simulation wired to rotation/usage/schemes
- [x] Defense system refinement foundation (matchup-based)
- [x] Position-specific playstyles affecting game outcomes

---

## COACH & CAREER
- [x] Prestige now affects recruitment and player interest foundation
- [x] Coach ratings foundation and career profile card
- [x] Rotation management now improves auto-rotation logic
- [ ] Team interest/hiring offers based on performance
- [x] Coach prestige updates at season end based on results

---

## FINANCES
- [ ] Budget validation: block signing/hiring if over budget
- [ ] Player salary determination (rating-based formula)
- [ ] Contract extensions and renewals
- [ ] Income system (sponsorships, tickets) — future feature

---

## GAME SIMULATION
- [x] Detailed user-team possession engine foundation wired to player stats
- [x] Basic box-score generation now reads from detailed possession outcomes
- [x] Game stats modal: box score, player stats per game
- [x] Rotation and usage affect game outcomes
- [x] Scheme vs scheme matchup outcomes
- [x] Weekly results stored, clickable from Dashboard
- [x] CPU-vs-CPU lightweight sim layer
- [x] Native selected-team quick simulation now generates and saves a simple final result for the current scheduled game
- [ ] Final score / team stats / player box / play-by-play visibility toggles
- [ ] Season-end: wipe game data, keep records + player season averages

---

## SEASON END LOOP & OFFSEASON

### End-of-Season Sequence (planned)
- [ ] Week 34: regular season ends — standings lock, playoff bracket seeds assigned
- [ ] Weeks 35–38: playoff bracket (top 8 teams, best-of-4 series, 4 weeks of games)
- [ ] After playoffs: champion crowned, season awards generated (MVP, best record, etc.)
- [ ] Offseason begins: player contracts expire, free agent pool opens
- [ ] Signing period (5 weeks): user can sign free agents, extend existing contracts, release players
- [ ] CPU teams also sign/release players during offseason — rosters change season to season
- [ ] End of offseason: rosters lock, new season seeds (week 1, new schedule generated)
- [ ] Player development pass runs at season end (age increases, ratings change based on performance + potential)
- [ ] Board confidence resets for new season; job security re-evaluated vs target
- [ ] Season stats archive: previous season stats stored, current season stats wiped

### Relegation & Promotion
- [ ] Bottom 2 primary league teams relegated to secondary at season end
- [ ] Top 2 secondary league teams promoted to primary at season end
- [ ] If user's team is relegated: career continues in secondary league (different schedule, weaker opponents, harder to recruit)
- [ ] If user's team is promoted (from secondary): career continues in primary — harder games, bigger budget expectations
- [ ] Relegated/promoted teams carry their roster; CPU teams get basic re-seeded rosters
- [ ] Board confidence takes a major hit for relegation; gets a boost for promotion

---

## SECONDARY LEAGUE EXPANSION
- [ ] Secondary league currently generates placeholder CPU results but has no depth
- [ ] Full secondary league expansion needed:
  - Complete team roster seeds for all secondary teams (currently thin)
  - Secondary league schedule generation (round-robin, 34 weeks)
  - CPU simulation for secondary games (same lightweight sim as primary)
  - Secondary league table and standings screen
  - Weekly roundup for secondary league
  - Scouting secondary league players as a distinct region/assignment
- [ ] Secondary league teams should feel meaningfully weaker than primary (lower ratings, less prestige, smaller budgets)
- [ ] Secondary league game results affect player season stats and form the same way primary does

---

## PLAYER TRADES
- [ ] Trade system planned for after scouting rework is complete
- [ ] Trade flow:
  1. Browse other teams' rosters for trade targets
  2. Propose trade (player + possible sweetener: budget/draft pick placeholder)
  3. CPU team evaluates using interest logic (ratings, fit, salary, need)
  4. CPU accepts / counters / rejects
  5. Trade executes: rosters swap immediately, contracts transfer
- [ ] Trade window: open only during season (weeks 1–30), closed during playoffs and signing period
- [ ] Trade value logic: based on player OVR, age, contract length, positional need
- [ ] User can only receive players that fit within their salary cap
- [ ] CPU teams also trade with each other (simulated in background) — rosters feel dynamic

---

## STANDINGS & PROGRESSION
- [ ] Relegation/promotion logic at season end (bottom 2 primary → secondary, top 2 secondary → primary)
- [ ] Playoff bracket (top 8 teams, best-of-4 format, 4 weeks)
- [x] Season-over-season coach history foundation

---

## COMPLETED ✅
- [x] Hamburger navigation with sidebar
- [x] Dashboard with team info, record, season progress bar
- [x] Recruiting tab with 5 sub-tabs (Agents, Scouting, Reports, Youth Reports, Negotiations)
- [x] Agent procedural generation (5 stats: OFF, DEF, EFF, POT, CON)
- [x] Agent badge system (17 badges across 4 categories, with descriptions)
- [x] Agent hiring from pool (removes from pool when hired)
- [x] Agent profile modal (stats, assignment, scouted players)
- [x] Agent assignment to league (scouting tab)
- [x] Busy agents hidden from dropdown
- [x] Roster tab
- [x] Strategy tab (Schemes, Rotation, Usage sub-tabs)
- [x] Standings tab (Liga Endesa + 2nd Division with playoff/relegation zones)
- [x] Youth Academy tab
- [x] Career tab with coach info and career history
- [x] Finances tab with budget breakdown and pie chart
- [x] Real ACB team budgets for all 18 primary + 17 secondary teams
- [x] Agent costs dynamically update Finances tab
- [x] Budget status indicator (healthy/warning/over budget)
- [x] Agent badge descriptions shown in profile and hiring pool
