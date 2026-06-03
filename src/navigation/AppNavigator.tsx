import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

import { useAppContext } from './AppContext';

import MainMenuScreen from '../screens/MainMenuScreen';
import NewCoachScreen from '../screens/NewCoachScreen';
import CoachPreferencesScreen from '../screens/CoachPreferencesScreen';

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerShown: false,
  animation: 'slide_from_right' as const,
  gestureEnabled: true,
  contentStyle: { backgroundColor: '#08080A' },
};

// ─── Route Components ────────────────────────────────────────────────────────

function MenuRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();

  return (
    <MainMenuScreen
      hasContinueSave={ctx.hasContinueSave}
      onContinue={() => ctx.openContinue((screen) => navigation.navigate(screen))}
      onNewGame={() => {
        ctx.setCareerSave(null);
        ctx.setDraft(null);
        ctx.setSelectedSlotId(null);
        ctx.setMenuStatusMessage(null);
        ctx.setContractStatusMessage(null);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('newCoach');
      }}
      onOpenLoadCareer={() => {
        ctx.setMenuStatusMessage(null);
        navigation.navigate('loadCareer');
      }}
      onOpenSettings={() => {
        ctx.setMenuStatusMessage(null);
        navigation.navigate('settings');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setMenuStatusMessage(null);
        ctx.setLegacyReturnScreen('menu');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.menuStatusMessage}
    />
  );
}

function LoadCareerRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const LoadCareerScreen = require('../screens/LoadCareerScreen').default;
  return (
    <LoadCareerScreen
      slots={ctx.saveStore.slots}
      onBack={() => navigation.navigate('menu')}
      onOpenSlot={(slotId: string) => ctx.openSaveSlot(slotId, (screen) => navigation.navigate(screen))}
      statusMessage={ctx.menuStatusMessage}
    />
  );
}

function SettingsRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const SettingsScreen = require('../screens/SettingsScreen').default;
  return (
    <SettingsScreen
      onBack={() => navigation.navigate('menu')}
      statusMessage={ctx.menuStatusMessage}
    />
  );
}

function NewCoachRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const { createCoachFromProfile, createCareerDraftFromCoach } = require('../state/careerStore');
  return (
    <NewCoachScreen
      initialValues={
        ctx.draft?.coach
          ? {
              firstName: ctx.draft.coach.firstName || '',
              lastName: ctx.draft.coach.lastName || '',
              age: ctx.draft.coach.age,
              nationality: ctx.draft.coach.nationality || '',
            }
          : undefined
      }
      onBack={() => ctx.returnToMenu()}
      onNext={(profile: any) => {
        const coach = createCoachFromProfile(profile);
        ctx.setDraft(createCareerDraftFromCoach(coach));
        navigation.navigate('preferences');
      }}
    />
  );
}

function PreferencesRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const { withCoachPreferences } = require('../state/careerStore');
  if (!ctx.draft) { return null; }
  return (
    <CoachPreferencesScreen
      draft={ctx.draft}
      onBack={() => navigation.navigate('newCoach')}
      onNext={async ({ offensiveScheme, defensiveScheme }: { offensiveScheme: string; defensiveScheme: string }) => {
        const nextDraft = withCoachPreferences(ctx.draft, offensiveScheme, defensiveScheme);
        ctx.setDraft(nextDraft);
        ctx.setContractStatusMessage(null);
        await ctx.routeDraftToNextStep(nextDraft, null, (screen) => navigation.navigate(screen));
      }}
    />
  );
}

function ContractOffersRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const ContractOffersScreen = require('../screens/ContractOffersScreen').default;
  const { acceptCoachContractOffer } = require('../state/careerStore');
  const { getPreferredDraftSlotId } = require('../state/saveStore');
  const getCreateCareerSaveFromAcceptedContract = () => require('../engine/careerEngine').createCareerSaveFromAcceptedContract;
  if (!ctx.draft) { return null; }
  return (
    <ContractOffersScreen
      draft={ctx.draft}
      onBack={() => ctx.returnToMenu()}
      onAccept={async (offerId: string) => {
        const acceptedOffer = (ctx.draft.contractOffers || []).find((offer: any) => offer.id === offerId);
        if (!acceptedOffer) {
          ctx.setContractStatusMessage('The selected contract could not be found.');
          return;
        }
        const nextDraft = acceptCoachContractOffer(ctx.draft, offerId);
        const slotId = ctx.selectedSlotId || getPreferredDraftSlotId(ctx.saveStore);
        const nextCareerSave = getCreateCareerSaveFromAcceptedContract()(nextDraft, acceptedOffer, slotId);
        const saved = await ctx.persistCareer(
          nextCareerSave,
          'Contract accepted. Career save created. Native dashboard is ready.',
        );
        if (saved) {
          ctx.setDraft(null);
          navigation.navigate('dashboard');
        }
      }}
      statusMessage={ctx.contractStatusMessage}
    />
  );
}

function DashboardRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const CareerDashboardScreen = require('../screens/CareerDashboardScreen').default;
  // Guard: if careerSave isn't in context yet (race between setState + navigate),
  // render nothing for this tick — React will re-render once state commits.
  // Do NOT navigate back to menu here; that creates a redirect loop on Continue.
  if (!ctx.careerSave) { return null; }
  return (
    <CareerDashboardScreen
      careerSave={ctx.careerSave}
      onOpenLeagueTable={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('leagueTable');
      }}
      onOpenWeeklyRoundup={() => {
        const roundupTarget = require('../engine/weeklyRoundupEngine').getLatestCompletedRoundupTarget(ctx.careerSave);
        if (!roundupTarget) {
          ctx.setCareerStatusMessage('No completed league roundup is available yet.');
          return;
        }
        ctx.setSelectedRoundupTarget(roundupTarget);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('weeklyRoundup');
      }}
      onOpenPostGameRecap={(gameId: string) => {
        ctx.setSelectedCompletedGameId(gameId);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('postGameRecap');
      }}
      onOpenGameHistory={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('gameHistory');
      }}
      onOpenTeamRoster={() => {
        ctx.setCareerStatusMessage(null);
        ctx.setTeamHubTab('roster');
        navigation.navigate('roster');
      }}
      onOpenRotation={() => {
        ctx.setCareerStatusMessage(null);
        ctx.setTeamHubTab('rotation');
        navigation.navigate('rotation');
      }}
      onOpenTeamStats={() => {
        ctx.setCareerStatusMessage(null);
        ctx.setTeamHubTab('stats');
        navigation.navigate('roster');
      }}
      onOpenLineupAnalysis={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('lineupAnalysis');
      }}
      onOpenDevelopmentPreview={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('developmentPreview');
      }}
      onOpenRecruiting={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruiting');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenRecruitingBoard={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruitingBoard');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenRecruitingPursuit={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruitingPursuit');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenOfferQueue={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('offerQueue');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenRecruitingOffers={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruitingOffers');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenWeeklySummary={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('weekly');
      }}
      onAdvanceWeek={async () => {
        const advanceWeek = require('../engine/weeklySimulationEngine').advanceWeek;
        const result = advanceWeek(ctx.careerSave);
        if (!result.ok || !result.nextCareerSave) {
          ctx.setCareerStatusMessage(result.message);
          return;
        }
        await ctx.persistCareer(result.nextCareerSave, result.message);
        navigation.navigate('weekly');
      }}
      onOpenScheduledGameDetails={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('scheduledGame');
      }}
      onOpenPlayerProfile={(playerId: string) => {
        ctx.setSelectedPlayerId(playerId);
        ctx.setPlayerProfileReturnScreen('dashboard');
        ctx.setCareerStatusMessage(null);
        navigation.navigate('playerProfile');
      }}
      onOpenAwards={() => navigation.navigate('awards')}
      onOpenPlayoffs={() => navigation.navigate('playoffBracket')}
      onOpenRelegation={() => navigation.navigate('relegation')}
      onOpenTrades={() => navigation.navigate('trades')}
      onOpenFinances={() => navigation.navigate('finances')}
      onStartPlayoffs={async () => {
        const { generatePlayoffBracket, advanceBracket } = require('../engine/playoffEngine');
        const bracket = generatePlayoffBracket(ctx.careerSave);
        const advanced = advanceBracket(bracket, ctx.careerSave);
        const nextSave = {
          ...ctx.careerSave,
          state: { ...ctx.careerSave.state, playoffBracket: advanced, seasonPhase: 'playoffs' },
        };
        await ctx.persistCareer(nextSave, 'Cuadro de playoffs generado.');
        navigation.navigate('playoffBracket');
      }}
      onStartNewSeason={async () => {
        const { startNewSeason } = require('../engine/newSeasonEngine');
        const nextSave = startNewSeason(ctx.careerSave);
        await ctx.persistCareer(nextSave, `Temporada ${nextSave.state.season} iniciada. ¡Buena suerte!`);
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('dashboard');
        navigation.navigate('legacy');
      }}
      onReturnToMenu={() => ctx.returnToMenu()}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RosterRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const TeamHubScreen = require('../screens/TeamHubScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <TeamHubScreen
      careerSave={ctx.careerSave}
      initialTab={ctx.teamHubTab}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenPlayerProfile={(playerId: string) => {
        ctx.setSelectedPlayerId(playerId);
        ctx.setPlayerProfileReturnScreen('roster');
        ctx.setCareerStatusMessage(null);
        navigation.navigate('playerProfile');
      }}
      onOpenWeeklySummary={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('weekly');
      }}
      onOpenRecruiting={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruiting');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenLeagueTable={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('leagueTable');
      }}
      onCareerSaveChange={(nextCareerSave: any) => {
        ctx.setCareerStatusMessage(null);
        ctx.stageCareerSave(nextCareerSave);
      }}
      onSaveRotation={async (nextCareerSave: any) => ctx.persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
      onOpenDevelopmentPreview={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('developmentPreview');
      }}
      onOpenRotationManager={() => {
        ctx.setCareerStatusMessage(null);
        ctx.setTeamHubTab('rotation');
        navigation.navigate('rotation');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function TeamStatsRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const TeamHubScreen = require('../screens/TeamHubScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <TeamHubScreen
      careerSave={ctx.careerSave}
      initialTab="stats"
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenPlayerProfile={(playerId: string) => {
        ctx.setSelectedPlayerId(playerId);
        ctx.setPlayerProfileReturnScreen('teamStats');
        ctx.setCareerStatusMessage(null);
        navigation.navigate('playerProfile');
      }}
      onOpenWeeklySummary={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('weekly');
      }}
      onOpenRecruiting={() => {
        void ctx.openRecruitingScreen('recruiting');
      }}
      onOpenLeagueTable={() => navigation.navigate('leagueTable')}
      onCareerSaveChange={(nextCareerSave: any) => {
        ctx.setCareerStatusMessage(null);
        ctx.stageCareerSave(nextCareerSave);
      }}
      onSaveRotation={async (nextCareerSave: any) => ctx.persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
      onOpenDevelopmentPreview={() => navigation.navigate('developmentPreview')}
      onOpenRotationManager={() => {
        ctx.setTeamHubTab('stats');
        navigation.navigate('rotation');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function PlayerProfileRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const PlayerProfileScreen = require('../screens/PlayerProfileScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <PlayerProfileScreen
      careerSave={ctx.careerSave}
      playerId={ctx.selectedPlayerId}
      backLabel={
        ctx.playerProfileReturnScreen === 'teamStats'
          ? 'Back To Team Stats'
          : ctx.playerProfileReturnScreen === 'dashboard'
            ? 'Back To Dashboard'
            : ctx.playerProfileReturnScreen === 'developmentPreview'
              ? 'Back To Development Preview'
              : 'Back To Team Roster'
      }
      onBack={() => navigation.goBack()}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenDevelopmentPreview={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('developmentPreview');
      }}
      onOpenPostGameRecap={(gameId: string) => {
        ctx.setSelectedCompletedGameId(gameId);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('postGameRecap');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('playerProfile');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function DevelopmentPreviewRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const DevelopmentPreviewScreen = require('../screens/DevelopmentPreviewScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <DevelopmentPreviewScreen
      careerSave={ctx.careerSave}
      onBackToDashboard={() => navigation.goBack()}
      onBackToRoster={() => navigation.goBack()}
      onOpenPlayerProfile={(playerId: string) => {
        ctx.setSelectedPlayerId(playerId);
        ctx.setPlayerProfileReturnScreen('developmentPreview');
        ctx.setCareerStatusMessage(null);
        navigation.navigate('playerProfile');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('developmentPreview');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RecruitingRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RecruitingScreen = require('../screens/RecruitingScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RecruitingScreen
      careerSave={ctx.careerSave}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => navigation.navigate('roster')}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenLeague={() => navigation.navigate('leagueTable')}
      onOpenScouts={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('scouts');
      }}
      onOpenAssignments={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('assignments');
      }}
      onOpenDiscoveredPlayers={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('discoveredPlayers');
      }}
      onOpenRecruitProfile={(recruitId: string) => {
        ctx.openRecruitProfile(recruitId, 'recruiting');
        navigation.navigate('recruitProfile');
      }}
      onOpenRecruitingBoard={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruitingBoard');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenRecruitingPursuit={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruitingPursuit');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenOfferQueue={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('offerQueue');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenRecruitingOffers={() => {
        const result = require('../engine/recruitGenerationEngine').ensureRecruitingPool(ctx.careerSave);
        const openScreen = () => {
          ctx.setCareerStatusMessage(result.didGenerate ? result.message : null);
          navigation.navigate('recruitingOffers');
        };
        if (result.didGenerate && result.nextCareerSave !== ctx.careerSave) {
          void ctx.persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
          return;
        }
        openScreen();
      }}
      onOpenSignings={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('signings');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('recruiting');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RecruitProfileRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RecruitProfileScreen = require('../screens/RecruitProfileScreen').default;
  const { toggleRecruitWatchlist } = require('../state/careerStore');
  if (!ctx.careerSave) { return null; }
  return (
    <RecruitProfileScreen
      careerSave={ctx.careerSave}
      recruitId={ctx.selectedRecruitId}
      onBack={() => navigation.goBack()}
      backButtonLabel={ctx.getRecruitProfileBackLabel()}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenRecruitingBoard={() => navigation.navigate('recruitingBoard')}
      onOpenRecruitingPursuit={() => navigation.navigate('recruitingPursuit')}
      onOpenRecruitingOffers={() => navigation.navigate('recruitingOffers')}
      onOpenOfferQueue={() => navigation.navigate('offerQueue')}
      onOpenOfferDraft={(recruitId: string) => {
        ctx.openRecruitingOfferDraft(recruitId, 'recruitProfile');
        navigation.navigate('recruitingOfferDraft');
      }}
      onToggleWatchlist={async (recruitId: string) => {
        const nextCareerSave = toggleRecruitWatchlist(ctx.careerSave, recruitId);
        await ctx.persistCareer(nextCareerSave, 'Recruit watchlist updated.');
      }}
      onScoutMore={async (recruitId: string) => {
        const result = require('../engine/scoutingProgressionEngine').scoutRecruit(ctx.careerSave, recruitId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onStartRecruiting={async (recruitId: string) => {
        const result = require('../engine/recruitingContactEngine').startRecruitingContact(ctx.careerSave, recruitId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onContactRecruit={async (recruitId: string) => {
        const result = require('../engine/recruitingContactEngine').contactRecruit(ctx.careerSave, recruitId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onAddToOfferQueue={async (recruitId: string) => {
        const nextCareerSave = require('../engine/recruitingOfferQueueEngine').addRecruitToOfferQueue(ctx.careerSave, recruitId);
        if (nextCareerSave === ctx.careerSave) { ctx.setCareerStatusMessage('This recruit is not ready for the offer queue yet.'); return; }
        await ctx.persistCareer(nextCareerSave, 'Recruit added to the offer preparation queue.');
      }}
      onRemoveFromOfferQueue={async (recruitId: string) => {
        const nextCareerSave = require('../engine/recruitingOfferQueueEngine').removeRecruitFromOfferQueue(ctx.careerSave, recruitId);
        await ctx.persistCareer(nextCareerSave, 'Recruit removed from the offer preparation queue.');
      }}
      onSendOffer={async (offerId: string) => {
        const result = require('../engine/recruitingOfferEngine').sendPreparedOffer(ctx.careerSave, offerId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onShowPlaceholderMessage={(message: string) => { ctx.setCareerStatusMessage(message); }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('recruitProfile');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RecruitingBoardRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RecruitingBoardScreen = require('../screens/RecruitingBoardScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RecruitingBoardScreen
      careerSave={ctx.careerSave}
      onBackToRecruiting={() => navigation.navigate('recruiting')}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenRecruitingPursuit={() => navigation.navigate('recruitingPursuit')}
      onOpenOfferQueue={() => navigation.navigate('offerQueue')}
      onOpenRecruitingOffers={() => navigation.navigate('recruitingOffers')}
      onOpenRecruitProfile={(recruitId: string) => {
        ctx.openRecruitProfile(recruitId, 'recruitingBoard');
        navigation.navigate('recruitProfile');
      }}
      onUpdatePriority={async (recruitId: string, priority: string) => {
        const nextCareerSave = require('../engine/recruitingBoardEngine').updateRecruitBoardPriority(ctx.careerSave, recruitId, priority);
        await ctx.persistCareer(nextCareerSave, `Recruit board priority updated to ${priority.toLowerCase()}.`);
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('recruitingBoard');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RecruitingPursuitRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RecruitingPursuitScreen = require('../screens/RecruitingPursuitScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RecruitingPursuitScreen
      careerSave={ctx.careerSave}
      onBackToRecruiting={() => navigation.navigate('recruiting')}
      onOpenRecruitingBoard={() => navigation.navigate('recruitingBoard')}
      onOpenOfferQueue={() => navigation.navigate('offerQueue')}
      onOpenRecruitingOffers={() => navigation.navigate('recruitingOffers')}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenRecruitProfile={(recruitId: string) => {
        ctx.openRecruitProfile(recruitId, 'recruitingPursuit');
        navigation.navigate('recruitProfile');
      }}
      onAddToOfferQueue={async (recruitId: string) => {
        const nextCareerSave = require('../engine/recruitingOfferQueueEngine').addRecruitToOfferQueue(ctx.careerSave, recruitId);
        if (nextCareerSave === ctx.careerSave) { ctx.setCareerStatusMessage('This recruit is not ready for the offer queue yet.'); return; }
        await ctx.persistCareer(nextCareerSave, 'Recruit added to the offer preparation queue.');
      }}
      onRemoveFromOfferQueue={async (recruitId: string) => {
        const nextCareerSave = require('../engine/recruitingOfferQueueEngine').removeRecruitFromOfferQueue(ctx.careerSave, recruitId);
        await ctx.persistCareer(nextCareerSave, 'Recruit removed from the offer preparation queue.');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('recruitingPursuit');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function OfferQueueRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RecruitingOfferQueueScreen = require('../screens/RecruitingOfferQueueScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RecruitingOfferQueueScreen
      careerSave={ctx.careerSave}
      onBackToRecruiting={() => navigation.navigate('recruiting')}
      onOpenRecruitingPursuit={() => navigation.navigate('recruitingPursuit')}
      onOpenRecruitingBoard={() => navigation.navigate('recruitingBoard')}
      onOpenRecruitingOffers={() => navigation.navigate('recruitingOffers')}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenRecruitProfile={(recruitId: string) => {
        ctx.openRecruitProfile(recruitId, 'offerQueue');
        navigation.navigate('recruitProfile');
      }}
      onOpenOfferDraft={(recruitId: string) => {
        ctx.openRecruitingOfferDraft(recruitId, 'offerQueue');
        navigation.navigate('recruitingOfferDraft');
      }}
      onRemoveRecruit={async (recruitId: string) => {
        const nextCareerSave = require('../engine/recruitingOfferQueueEngine').removeRecruitFromOfferQueue(ctx.careerSave, recruitId);
        await ctx.persistCareer(nextCareerSave, 'Recruit removed from the offer preparation queue.');
      }}
      onUpdatePriority={async (recruitId: string, priority: string) => {
        const nextCareerSave = require('../engine/recruitingOfferQueueEngine').updateOfferQueuePriority(ctx.careerSave, recruitId, priority);
        await ctx.persistCareer(nextCareerSave, `Offer queue priority updated to ${priority.toLowerCase()}.`);
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('offerQueue');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RecruitingOffersRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RecruitingOffersScreen = require('../screens/RecruitingOffersScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RecruitingOffersScreen
      careerSave={ctx.careerSave}
      onBackToRecruiting={() => navigation.navigate('recruiting')}
      onOpenOfferQueue={() => navigation.navigate('offerQueue')}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenOfferDraft={(recruitId: string) => {
        ctx.openRecruitingOfferDraft(recruitId, 'recruitingOffers');
        navigation.navigate('recruitingOfferDraft');
      }}
      onOpenRecruitProfile={(recruitId: string) => {
        ctx.openRecruitProfile(recruitId, 'recruitingOffers');
        navigation.navigate('recruitProfile');
      }}
      onSendOffer={async (offerId: string) => {
        const result = require('../engine/recruitingOfferEngine').sendPreparedOffer(ctx.careerSave, offerId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onFollowUpOffer={async (offerId: string, type: string) => {
        const result = require('../engine/recruitingOfferFollowUpEngine').followUpOffer(ctx.careerSave, offerId, type);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('recruitingOffers');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RecruitingOfferDraftRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RecruitingOfferDraftScreen = require('../screens/RecruitingOfferDraftScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RecruitingOfferDraftScreen
      careerSave={ctx.careerSave}
      recruitId={ctx.selectedRecruitId}
      onBack={() => navigation.goBack()}
      backButtonLabel={ctx.getRecruitingOfferDraftBackLabel()}
      onOpenRecruitProfile={(recruitId: string) => {
        ctx.openRecruitProfile(recruitId, 'recruitingOfferDraft');
        navigation.navigate('recruitProfile');
      }}
      onOpenRecruitingOffers={() => navigation.navigate('recruitingOffers')}
      onSaveDraft={async (recruitId: string, input: any) => {
        const result = require('../engine/recruitingOfferEngine').createDraftOffer(ctx.careerSave, recruitId, input);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onUpdateDraft={async (offerId: string, input: any) => {
        const result = require('../engine/recruitingOfferEngine').updateDraftOffer(ctx.careerSave, offerId, input);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onMarkPrepared={async (offerId: string) => {
        const result = require('../engine/recruitingOfferEngine').markOfferPrepared(ctx.careerSave, offerId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onSendOffer={async (offerId: string) => {
        const result = require('../engine/recruitingOfferEngine').sendPreparedOffer(ctx.careerSave, offerId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onWithdrawOffer={async (offerId: string) => {
        const result = require('../engine/recruitingOfferEngine').withdrawOffer(ctx.careerSave, offerId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onFollowUpOffer={async (offerId: string, type: string) => {
        const result = require('../engine/recruitingOfferFollowUpEngine').followUpOffer(ctx.careerSave, offerId, type);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('recruitingOfferDraft');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function LineupAnalysisRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const TeamHubScreen = require('../screens/TeamHubScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <TeamHubScreen
      careerSave={ctx.careerSave}
      initialTab="lineup"
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenPlayerProfile={(playerId: string) => {
        ctx.setSelectedPlayerId(playerId);
        ctx.setPlayerProfileReturnScreen('lineupAnalysis');
        ctx.setCareerStatusMessage(null);
        navigation.navigate('playerProfile');
      }}
      onOpenWeeklySummary={() => navigation.navigate('weekly')}
      onOpenRecruiting={() => { void ctx.openRecruitingScreen('recruiting'); }}
      onOpenLeagueTable={() => navigation.navigate('leagueTable')}
      onCareerSaveChange={(nextCareerSave: any) => {
        ctx.setCareerStatusMessage(null);
        ctx.stageCareerSave(nextCareerSave);
      }}
      onSaveRotation={async (nextCareerSave: any) => ctx.persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
      onOpenDevelopmentPreview={() => navigation.navigate('developmentPreview')}
      onOpenRotationManager={() => navigation.navigate('rotation')}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}


function RelegationRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RelegationScreen = require('../screens/RelegationScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RelegationScreen
      careerSave={ctx.careerSave}
      onBack={() => navigation.navigate('dashboard')}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => navigation.navigate('roster')}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenLeague={() => navigation.navigate('leagueTable')}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function SigningsRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const SigningsScreen = require('../screens/SigningsScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <SigningsScreen
      careerSave={ctx.careerSave}
      onBack={() => navigation.navigate('recruiting')}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => navigation.navigate('roster')}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenLeague={() => navigation.navigate('leagueTable')}
      onSignPlayer={async (offerId: string) => {
        const result = require('../engine/signingEngine').signPlayer(ctx.careerSave, offerId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}



function FinancesRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const FinancesScreen = require('../screens/FinancesScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <FinancesScreen
      careerSave={ctx.careerSave}
      onBack={() => navigation.goBack()}
      onCareerSaveUpdate={async (next: any) => {
        await ctx.persistCareer(next, null);
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function TradeRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const TradeScreen = require('../screens/TradeScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <TradeScreen
      careerSave={ctx.careerSave}
      onBack={() => navigation.goBack()}
      onCareerSaveUpdate={async (next: any) => {
        await ctx.persistCareer(next, null);
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function ScoutsRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const ScoutsScreen = require('../screens/ScoutsScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <ScoutsScreen
      careerSave={ctx.careerSave}
      onBackToScouting={() => navigation.navigate('recruiting')}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => navigation.navigate('roster')}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenLeague={() => navigation.navigate('leagueTable')}
      onHireScout={async (scoutId: string) => {
        const result = require('../engine/scoutAssignmentEngine').hireScout(ctx.careerSave, scoutId);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function AssignmentsRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const ScoutAssignmentsScreen = require('../screens/ScoutAssignmentsScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <ScoutAssignmentsScreen
      careerSave={ctx.careerSave}
      onBackToScouting={() => navigation.navigate('recruiting')}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => navigation.navigate('roster')}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenLeague={() => navigation.navigate('leagueTable')}
      onCreateAssignment={async (scoutId: string, region: string, targetType: string) => {
        const result = require('../engine/scoutAssignmentEngine').createScoutingAssignment(ctx.careerSave, scoutId, region, targetType);
        if (!result.ok || !result.nextCareerSave) { ctx.setCareerStatusMessage(result.message); return; }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function DiscoveredPlayersRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const DiscoveredPlayersScreen = require('../screens/DiscoveredPlayersScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <DiscoveredPlayersScreen
      careerSave={ctx.careerSave}
      onBackToScouting={() => navigation.navigate('recruiting')}
      onOpenRecruitProfile={(recruitId: string) => {
        ctx.openRecruitProfile(recruitId, 'recruiting');
        navigation.navigate('recruitProfile');
      }}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => navigation.navigate('roster')}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenScouting={() => navigation.navigate('recruiting')}
      onOpenLeague={() => navigation.navigate('leagueTable')}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function RotationRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const RotationScreen = require('../screens/RotationScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <RotationScreen
      careerSave={ctx.careerSave}
      onBackToRoster={() => {
        ctx.setTeamHubTab('rotation');
        navigation.navigate('roster');
      }}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenLineupAnalysis={() => navigation.navigate('lineupAnalysis')}
      onCareerSaveChange={(nextCareerSave: any) => {
        ctx.setCareerStatusMessage(null);
        ctx.stageCareerSave(nextCareerSave);
      }}
      onSaveRotation={async (nextCareerSave: any) => ctx.persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function WeeklyRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const WeeklySummaryScreen = require('../screens/WeeklySummaryScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <WeeklySummaryScreen
      careerSave={ctx.careerSave}
      onBackToDashboard={() => navigation.goBack()}
      onOpenGameHistory={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('gameHistory');
      }}
      onOpenLeagueTable={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('leagueTable');
      }}
      onOpenWeeklyRoundup={() => {
        const roundupTarget = require('../engine/weeklyRoundupEngine').getPreferredWeeklyRoundupTarget(ctx.careerSave);
        if (!roundupTarget) {
          ctx.setCareerStatusMessage('No completed league roundup is available yet.');
          return;
        }
        ctx.setSelectedRoundupTarget(roundupTarget);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('weeklyRoundup');
      }}
      onOpenLatestRecap={() => {
        const latestCompletedGame = require('../engine/gameHistoryEngine').getLatestSelectedTeamGameHistoryEntry(ctx.careerSave);
        if (!latestCompletedGame) {
          ctx.setCareerStatusMessage('No completed recap is available yet.');
          return;
        }
        ctx.setSelectedCompletedGameId(latestCompletedGame.gameId);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('postGameRecap');
      }}
      onOpenRecruitingBoard={() => {
        ctx.setCareerStatusMessage(null);
        void ctx.openRecruitingScreen('recruiting');
      }}
      onOpenTeamRoster={() => {
        ctx.setCareerStatusMessage(null);
        ctx.setTeamHubTab('roster');
        navigation.navigate('roster');
      }}
      onOpenRotation={() => {
        ctx.setCareerStatusMessage(null);
        ctx.setTeamHubTab('rotation');
        navigation.navigate('rotation');
      }}
      onOpenScheduledGameDetails={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('scheduledGame');
      }}
      onAdvanceWeek={async () => {
        const advanceWeek = require('../engine/weeklySimulationEngine').advanceWeek;
        const result = advanceWeek(ctx.careerSave);
        if (!result.ok || !result.nextCareerSave) {
          ctx.setCareerStatusMessage(result.message);
          return;
        }
        await ctx.persistCareer(result.nextCareerSave, result.message);
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('weekly');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function LeagueTableRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const LeagueTableScreen = require('../screens/LeagueTableScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <LeagueTableScreen
      careerSave={ctx.careerSave}
      onBackToDashboard={() => navigation.goBack()}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => {
        ctx.setTeamHubTab('roster');
        navigation.navigate('roster');
      }}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenRecruiting={() => { void ctx.openRecruitingScreen('recruiting'); }}
      onOpenLatestRoundup={() => {
        const roundupTarget = require('../engine/weeklyRoundupEngine').getLatestCompletedRoundupTarget(ctx.careerSave);
        if (!roundupTarget) {
          ctx.setCareerStatusMessage('No completed league roundup is available yet.');
          return;
        }
        ctx.setSelectedRoundupTarget(roundupTarget);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('weeklyRoundup');
      }}
      onOpenGameHistory={() => {
        ctx.setCareerStatusMessage(null);
        navigation.navigate('gameHistory');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('leagueTable');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function WeeklyRoundupRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const WeeklyRoundupScreen = require('../screens/WeeklyRoundupScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <WeeklyRoundupScreen
      careerSave={ctx.careerSave}
      target={ctx.selectedRoundupTarget}
      onBackToWeeklySummary={() => navigation.navigate('weekly')}
      onBackToDashboard={() => navigation.navigate('dashboard')}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => {
        ctx.setTeamHubTab('roster');
        navigation.navigate('roster');
      }}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenRecruiting={() => { void ctx.openRecruitingScreen('recruiting'); }}
      onOpenLeagueTable={() => navigation.navigate('leagueTable')}
      onOpenSelectedRecap={(gameId: string) => {
        ctx.setSelectedCompletedGameId(gameId);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('postGameRecap');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('weeklyRoundup');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function ScheduledGameRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const ScheduledGameDetailsScreen = require('../screens/ScheduledGameDetailsScreen').default;
  const { updateCareerSaveSelectedGamePlan } = require('../state/careerStore');
  if (!ctx.careerSave) { return null; }
  return (
    <ScheduledGameDetailsScreen
      careerSave={ctx.careerSave}
      onBackToWeeklySummary={() => navigation.navigate('weekly')}
      onOpenPostGameRecap={() => {
        const completedGame = require('../engine/scheduleEngine').getCompletedGameResultForWeek(ctx.careerSave, ctx.careerSave.state.week);
        if (!completedGame) {
          ctx.setCareerStatusMessage('No completed game recap is available for this week yet.');
          return;
        }
        ctx.setSelectedCompletedGameId(completedGame.gameId);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('postGameRecap');
      }}
      onSaveGamePlan={async (gamePlan: any) => {
        let nextCareerSave = updateCareerSaveSelectedGamePlan(ctx.careerSave, gamePlan);
        if (nextCareerSave === ctx.careerSave) {
          const weeklyEngine = require('../engine/weeklySimulationEngine');
          const careerStore = require('../state/careerStore');
          const seededWeeklyContext = weeklyEngine.buildWeeklyContextSnapshot(ctx.careerSave, ctx.careerSave.state.week);
          nextCareerSave = careerStore.updateCareerSaveWeeklyContext(ctx.careerSave, {
            ...seededWeeklyContext,
            selectedGamePlan: gamePlan,
          });
        }
        return ctx.persistCareer(nextCareerSave, 'Game plan saved for the current week.');
      }}
      onOpenSimulateGame={() => navigation.navigate('simulateGame')}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeamHub={() => navigation.navigate('roster')}
      onOpenRecruiting={() => { void ctx.openRecruitingScreen('recruiting'); }}
      onOpenLeagueTable={() => navigation.navigate('leagueTable')}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function SimulateGameRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const SimulateGameScreen = require('../screens/SimulateGameScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <SimulateGameScreen
      careerSave={ctx.careerSave}
      onBackToPrepareGame={() => navigation.navigate('scheduledGame')}
      onBackToWeeklySummary={() => navigation.navigate('weekly')}
      onSimulateGame={async () => {
        const simulateSimpleScheduledGame = require('../engine/simpleGameSimulationEngine').simulateSimpleScheduledGame;
        const result = simulateSimpleScheduledGame(ctx.careerSave);
        if (!result.ok || !result.nextCareerSave) {
          ctx.setCareerStatusMessage(result.message);
          return result;
        }
        await ctx.persistCareer(result.nextCareerSave, result.message);
        return result;
      }}
      onOpenPostGameRecap={() => {
        const completedGame = require('../engine/scheduleEngine').getCompletedGameResultForWeek(ctx.careerSave, ctx.careerSave.state.week);
        if (!completedGame) {
          ctx.setCareerStatusMessage('No completed game recap is available for this week yet.');
          return;
        }
        ctx.setSelectedCompletedGameId(completedGame.gameId);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('postGameRecap');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function GameHistoryRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const GameHistoryScreen = require('../screens/GameHistoryScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <GameHistoryScreen
      careerSave={ctx.careerSave}
      onBackToDashboard={() => navigation.goBack()}
      onOpenDashboard={() => navigation.navigate('dashboard')}
      onOpenTeam={() => {
        ctx.setTeamHubTab('roster');
        navigation.navigate('roster');
      }}
      onOpenWeek={() => navigation.navigate('weekly')}
      onOpenRecruiting={() => { void ctx.openRecruitingScreen('recruiting'); }}
      onOpenLeague={() => navigation.navigate('leagueTable')}
      onOpenRecap={(gameId: string) => {
        ctx.setSelectedCompletedGameId(gameId);
        ctx.setCareerStatusMessage(null);
        navigation.navigate('postGameRecap');
      }}
      onOpenLegacyPrototype={() => {
        ctx.setLegacyReturnScreen('gameHistory');
        navigation.navigate('legacy');
      }}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function PostGameRecapRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const PostGameRecapScreen = require('../screens/PostGameRecapScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <PostGameRecapScreen
      careerSave={ctx.careerSave}
      gameId={ctx.selectedCompletedGameId}
      onContinue={() => ctx.continueFromPostGameRecap((screen) => navigation.navigate(screen))}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function PlayoffBracketRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const PlayoffBracketScreen = require('../screens/PlayoffBracketScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <PlayoffBracketScreen
      careerSave={ctx.careerSave}
      onOpenSeries={(seriesId: string) => {
        ctx.setSelectedPlayoffSeriesId(seriesId);
        navigation.navigate('playoffSeries');
      }}
      onBack={() => navigation.navigate('dashboard')}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function PlayoffSeriesRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const PlayoffSeriesScreen = require('../screens/PlayoffSeriesScreen').default;
  const { applyPlayoffGameResult, generatePlayoffBracket } = require('../engine/playoffEngine');
  if (!ctx.careerSave) { return null; }
  return (
    <PlayoffSeriesScreen
      careerSave={ctx.careerSave}
      seriesId={ctx.selectedPlayoffSeriesId}
      onSimulateGame={async () => {
        // Use simple game simulation result (homeScore/awayScore) for the playoff game
        const series = [...ctx.careerSave.state.playoffBracket?.cuartos ?? [],
          ...ctx.careerSave.state.playoffBracket?.semifinal ?? [],
          ctx.careerSave.state.playoffBracket?.final].find((s) => s?.id === ctx.selectedPlayoffSeriesId);
        if (!series) return;
        const { getNextPlayoffGame } = require('../engine/playoffEngine');
        const nextGame = getNextPlayoffGame(series);
        if (!nextGame) return;
        // Simulate scores using the existing simple simulation engine approach
        const { simulateTeamVsTeam } = require('../engine/playoffSimHelper');
        const { homeScore, awayScore } = simulateTeamVsTeam(ctx.careerSave, nextGame.homeTeamId, nextGame.awayTeamId);
        const nextSave = applyPlayoffGameResult(ctx.careerSave, ctx.selectedPlayoffSeriesId, homeScore, awayScore);
        await ctx.persistCareer(nextSave, `Partido ${nextGame.gameNumber} registrado.`);
        // If series is now over, navigate back to bracket
        const updatedSeries = [...nextSave.state.playoffBracket?.cuartos ?? [],
          ...nextSave.state.playoffBracket?.semifinal ?? [],
          nextSave.state.playoffBracket?.final].find((s) => s?.id === ctx.selectedPlayoffSeriesId);
        if (updatedSeries?.winnerId) navigation.navigate('playoffBracket');
      }}
      onBack={() => navigation.navigate('playoffBracket')}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function AwardsRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const AwardsScreen = require('../screens/AwardsScreen').default;
  if (!ctx.careerSave) { return null; }
  return (
    <AwardsScreen
      careerSave={ctx.careerSave}
      onBack={() => navigation.goBack()}
      statusMessage={ctx.careerStatusMessage}
    />
  );
}

function LegacyRoute() {
  const ctx = useAppContext();
  const navigation = useNavigation<any>();
  const LegacyPrototypeScreen = require('../screens/LegacyPrototypeScreen').default;
  return (
    <LegacyPrototypeScreen
      onBack={() => navigation.goBack()}
    />
  );
}

// ─── Navigator ────────────────────────────────────────────────────────────────

export default function AppNavigator() {
  return (
    <Stack.Navigator id="root" screenOptions={screenOptions} initialRouteName="menu">
      <Stack.Screen name="menu" component={MenuRoute} />
      <Stack.Screen name="loadCareer" component={LoadCareerRoute} />
      <Stack.Screen name="settings" component={SettingsRoute} />
      <Stack.Screen name="newCoach" component={NewCoachRoute} />
      <Stack.Screen name="preferences" component={PreferencesRoute} />
      <Stack.Screen name="contractOffers" component={ContractOffersRoute} />
      <Stack.Screen name="dashboard" component={DashboardRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="roster" component={RosterRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="teamStats" component={TeamStatsRoute} />
      <Stack.Screen name="playerProfile" component={PlayerProfileRoute} />
      <Stack.Screen name="developmentPreview" component={DevelopmentPreviewRoute} />
      <Stack.Screen name="recruiting" component={RecruitingRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="recruitProfile" component={RecruitProfileRoute} />
      <Stack.Screen name="recruitingBoard" component={RecruitingBoardRoute} />
      <Stack.Screen name="recruitingPursuit" component={RecruitingPursuitRoute} />
      <Stack.Screen name="offerQueue" component={OfferQueueRoute} />
      <Stack.Screen name="recruitingOffers" component={RecruitingOffersRoute} />
      <Stack.Screen name="recruitingOfferDraft" component={RecruitingOfferDraftRoute} />
      <Stack.Screen name="lineupAnalysis" component={LineupAnalysisRoute} />
      <Stack.Screen name="relegation" component={RelegationRoute} />
      <Stack.Screen name="signings" component={SigningsRoute} />
      <Stack.Screen name="trades" component={TradeRoute} />
      <Stack.Screen name="finances" component={FinancesRoute} />
      <Stack.Screen name="scouts" component={ScoutsRoute} />
      <Stack.Screen name="assignments" component={AssignmentsRoute} />
      <Stack.Screen name="discoveredPlayers" component={DiscoveredPlayersRoute} />
      <Stack.Screen name="rotation" component={RotationRoute} />
      <Stack.Screen name="weekly" component={WeeklyRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="leagueTable" component={LeagueTableRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="weeklyRoundup" component={WeeklyRoundupRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="scheduledGame" component={ScheduledGameRoute} />
      <Stack.Screen name="simulateGame" component={SimulateGameRoute} />
      <Stack.Screen name="gameHistory" component={GameHistoryRoute} />
      <Stack.Screen name="postGameRecap" component={PostGameRecapRoute} />
      <Stack.Screen name="awards" component={AwardsRoute} />
      <Stack.Screen name="playoffBracket" component={PlayoffBracketRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="playoffSeries" component={PlayoffSeriesRoute} />
      <Stack.Screen name="legacy" component={LegacyRoute} />
    </Stack.Navigator>
  );
}
