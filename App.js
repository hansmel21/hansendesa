import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';

import MainMenuScreen from './src/screens/MainMenuScreen';
import NewCoachScreen from './src/screens/NewCoachScreen';
import CoachPreferencesScreen from './src/screens/CoachPreferencesScreen';
import {
  acceptCoachContractOffer,
  createCareerDraftFromCoach,
  createCoachFromProfile,
  toggleRecruitWatchlist,
  updateCareerSaveSelectedGamePlan,
  withCoachContractOffers,
  withCoachPreferences,
} from './src/state/careerStore';
import {
  createInitialSaveStore,
  getLatestCareerSlot,
  getPreferredDraftSlotId,
  hasAnyCareerData,
  loadSaveStore,
  persistSaveStore,
  upsertDraftSlot,
  upsertSaveSlot,
} from './src/state/saveStore';

function NativeLoadingView() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color="#E76A33" />
      <Text style={styles.loadingText}>Loading Liga Endesa Manager...</Text>
    </View>
  );
}

function getLegacyPrototypeScreen() {
  return require('./src/screens/LegacyPrototypeScreen').default;
}

function getContractOffersScreen() {
  return require('./src/screens/ContractOffersScreen').default;
}

function getCareerDashboardScreen() {
  return require('./src/screens/CareerDashboardScreen').default;
}

function getTeamRosterScreen() {
  return require('./src/screens/TeamRosterScreen').default;
}

function getTeamHubScreen() {
  return require('./src/screens/TeamHubScreen').default;
}

function getRotationScreen() {
  return require('./src/screens/RotationScreen').default;
}

function getWeeklySummaryScreen() {
  return require('./src/screens/WeeklySummaryScreen').default;
}

function getScheduledGameDetailsScreen() {
  return require('./src/screens/ScheduledGameDetailsScreen').default;
}

function getSimulateGameScreen() {
  return require('./src/screens/SimulateGameScreen').default;
}

function getGameHistoryScreen() {
  return require('./src/screens/GameHistoryScreen').default;
}

function getPostGameRecapScreen() {
  return require('./src/screens/PostGameRecapScreen').default;
}

function getLeagueTableScreen() {
  return require('./src/screens/LeagueTableScreen').default;
}

function getWeeklyRoundupScreen() {
  return require('./src/screens/WeeklyRoundupScreen').default;
}

function getTeamStatsScreen() {
  return require('./src/screens/TeamStatsScreen').default;
}

function getPlayerProfileScreen() {
  return require('./src/screens/PlayerProfileScreen').default;
}

function getLineupAnalysisScreen() {
  return require('./src/screens/LineupAnalysisScreen').default;
}

function getDevelopmentPreviewScreen() {
  return require('./src/screens/DevelopmentPreviewScreen').default;
}

function getRecruitingScreen() {
  return require('./src/screens/RecruitingScreen').default;
}

function getLoadCareerScreen() {
  return require('./src/screens/LoadCareerScreen').default;
}

function getSettingsScreen() {
  return require('./src/screens/SettingsScreen').default;
}

function getScoutsScreen() {
  return require('./src/screens/ScoutsScreen').default;
}

function getScoutAssignmentsScreen() {
  return require('./src/screens/ScoutAssignmentsScreen').default;
}

function getDiscoveredPlayersScreen() {
  return require('./src/screens/DiscoveredPlayersScreen').default;
}

function getRecruitProfileScreen() {
  return require('./src/screens/RecruitProfileScreen').default;
}

function getRecruitingBoardScreen() {
  return require('./src/screens/RecruitingBoardScreen').default;
}

function getRecruitingPursuitScreen() {
  return require('./src/screens/RecruitingPursuitScreen').default;
}

function getRecruitingOfferQueueScreen() {
  return require('./src/screens/RecruitingOfferQueueScreen').default;
}

function getRecruitingOfferDraftScreen() {
  return require('./src/screens/RecruitingOfferDraftScreen').default;
}

function getRecruitingOffersScreen() {
  return require('./src/screens/RecruitingOffersScreen').default;
}

function getAdvanceWeek() {
  return require('./src/engine/weeklySimulationEngine').advanceWeek;
}

function getSimulateSimpleScheduledGame() {
  return require('./src/engine/simpleGameSimulationEngine').simulateSimpleScheduledGame;
}

function getGenerateCoachContractOffers() {
  return require('./src/engine/contractEngine').generateCoachContractOffers;
}

function getCreateCareerSaveFromAcceptedContract() {
  return require('./src/engine/careerEngine').createCareerSaveFromAcceptedContract;
}

const BOOT_PROBE_MODE = false;

export default function App() {
  if (BOOT_PROBE_MODE) {
    return (
      <View style={styles.bootProbe}>
        <StatusBar barStyle="light-content" backgroundColor="#08080A" />
        <Text style={styles.bootProbeTitle}>Boot Probe OK</Text>
        <Text style={styles.bootProbeBody}>React Native mounted. The blank screen is in the app render path, not the native activity bootstrap.</Text>
      </View>
    );
  }

  const [screen, setScreen] = useState('menu');
  const [backReturnScreen, setBackReturnScreen] = useState('dashboard');
  const [teamHubTab, setTeamHubTab] = useState('roster');
  const [legacyReturnScreen, setLegacyReturnScreen] = useState('menu');
  const [menuStatusMessage, setMenuStatusMessage] = useState(null);
  const [contractStatusMessage, setContractStatusMessage] = useState(null);
  const [careerStatusMessage, setCareerStatusMessage] = useState(null);
  const [saveStore, setSaveStore] = useState(createInitialSaveStore());
  const [draft, setDraft] = useState(null);
  const [careerSave, setCareerSave] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [selectedCompletedGameId, setSelectedCompletedGameId] = useState(null);
  const [selectedRoundupTarget, setSelectedRoundupTarget] = useState(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [selectedRecruitId, setSelectedRecruitId] = useState(null);
  const [playerProfileReturnScreen, setPlayerProfileReturnScreen] = useState('roster');
  const [recruitProfileReturnScreen, setRecruitProfileReturnScreen] = useState('recruiting');
  const [recruitingOfferDraftReturnScreen, setRecruitingOfferDraftReturnScreen] = useState('offerQueue');
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    let mounted = true;
    loadSaveStore()
      .then((result) => {
        if (mounted) {
          setSaveStore(result.state);
          if (result.errorMessage) {
            setMenuStatusMessage(result.errorMessage);
          }
        }
      })
      .finally(() => {
        if (mounted) {
          setIsBootstrapping(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const hasContinueSave = useMemo(() => hasAnyCareerData(saveStore), [saveStore]);

  async function persistAndSetSaveStore(nextStore) {
    setSaveStore(nextStore);
    return persistSaveStore(nextStore);
  }

  function returnToMenu(message = null) {
    setMenuStatusMessage(message);
    setContractStatusMessage(null);
    setCareerStatusMessage(null);
    setScreen('menu');
  }

  function openScreenWithBack(nextScreen, returnScreen = screen) {
    setBackReturnScreen(returnScreen || 'dashboard');
    setScreen(nextScreen);
  }

  function returnToPreviousScreen(fallback = 'dashboard') {
    setScreen(backReturnScreen || fallback);
  }

  async function persistDraft(nextDraft, slotId, successMessage = null) {
    const nextStore = upsertDraftSlot(saveStore, slotId, {
      ...nextDraft,
      updatedAt: new Date().toISOString(),
    });
    setDraft(nextStore.slots.find((slot) => slot.slotId === slotId)?.draft ?? nextDraft);
    setSelectedSlotId(slotId);
    const persistResult = await persistAndSetSaveStore(nextStore);
    if (!persistResult.ok) {
      setContractStatusMessage(persistResult.errorMessage || 'Failed to save the draft.');
      return false;
    }
    if (successMessage) {
      setContractStatusMessage(successMessage);
    }
    return true;
  }

  async function persistCareer(nextCareerSave, successMessage = null) {
    const nextStore = upsertSaveSlot(saveStore, nextCareerSave);
    setCareerSave(nextCareerSave);
    setSelectedSlotId(nextCareerSave.metadata.slotId);
    const persistResult = await persistAndSetSaveStore(nextStore);
    if (!persistResult.ok) {
      setCareerStatusMessage(persistResult.errorMessage || 'Failed to save the career.');
      return false;
    }
    if (successMessage) {
      setCareerStatusMessage(successMessage);
    } else if (!persistResult.isPersistentStorageAvailable) {
      setCareerStatusMessage('Career created for this session only. Native persistence is unavailable.');
    }
    return true;
  }

  function stageCareerSave(nextCareerSave) {
    setCareerSave(nextCareerSave);
    setSelectedSlotId(nextCareerSave.metadata.slotId);
  }

  async function openRecruitingScreen(targetScreen = 'recruiting') {
    if (!careerSave) {
      setCareerStatusMessage('No active career save is loaded.');
      return;
    }
    const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
    const openScreen = () => {
      setCareerStatusMessage(result.didGenerate ? result.message : null);
      setScreen(targetScreen);
    };
    if (result.didGenerate && result.nextCareerSave !== careerSave) {
      await persistCareer(result.nextCareerSave, result.message);
    }
    openScreen();
  }

  async function routeDraftToNextStep(nextDraft, preferredSlotId = null) {
    const slotId = preferredSlotId || selectedSlotId || getPreferredDraftSlotId(saveStore);
    const saved = await persistDraft(nextDraft, slotId);
    if (!saved) {
      return;
    }
    if (nextDraft.contractOffers?.length) {
      setScreen('contractOffers');
      return;
    }
    if (nextDraft.preferredOffensiveScheme && nextDraft.preferredDefensiveScheme) {
      const offers = getGenerateCoachContractOffers()(nextDraft);
      const draftWithOffers = withCoachContractOffers(nextDraft, offers);
      await persistDraft(draftWithOffers, slotId);
      setDraft(draftWithOffers);
      setScreen('contractOffers');
      return;
    }
    setScreen('preferences');
  }

  function openSaveSlot(slotId) {
    const slot = saveStore.slots.find((entry) => entry.slotId === slotId) || null;
    if (!slot) {
      setMenuStatusMessage('The selected save slot could not be found.');
      return;
    }

    if (slot.save) {
      setCareerSave(slot.save);
      setDraft(null);
      setSelectedSlotId(slot.slotId);
      setMenuStatusMessage(null);
      setCareerStatusMessage(null);
      setScreen('dashboard');
      return;
    }

    if (slot.draft) {
      setCareerSave(null);
      setDraft(slot.draft);
      setSelectedSlotId(slot.slotId);
      setMenuStatusMessage(null);
      if (slot.draft.contractOffers?.length || slot.draft.acceptedContractOfferId) {
        setContractStatusMessage(
          slot.draft.acceptedContractOfferId
            ? 'Contract accepted. Career save creation and dashboard will be added next.'
            : null,
        );
        setScreen('contractOffers');
      } else if (slot.draft.preferredOffensiveScheme && slot.draft.preferredDefensiveScheme) {
        void routeDraftToNextStep(slot.draft, slot.slotId);
      } else {
        setScreen('preferences');
      }
      return;
    }

    setMenuStatusMessage('That save slot is empty.');
  }

  function openContinue() {
    const latestSlot = getLatestCareerSlot(saveStore);
    if (!latestSlot) {
      setMenuStatusMessage('No saved career found.');
      return;
    }
    openSaveSlot(latestSlot.slotId);
  }

  function getRecruitProfileBackLabel() {
    if (recruitProfileReturnScreen === 'recruitingBoard') return 'Back To Recruiting Board';
    if (recruitProfileReturnScreen === 'recruitingPursuit') return 'Back To Recruiting Pursuit';
    if (recruitProfileReturnScreen === 'offerQueue') return 'Back To Offer Queue';
    if (recruitProfileReturnScreen === 'recruitingOffers') return 'Back To Recruiting Offers';
    if (recruitProfileReturnScreen === 'recruitingOfferDraft') return 'Back To Offer Draft';
    return 'Back To Recruiting';
  }

  function getRecruitingOfferDraftBackLabel() {
    if (recruitingOfferDraftReturnScreen === 'recruitProfile') return 'Back To Recruit Profile';
    if (recruitingOfferDraftReturnScreen === 'recruitingOffers') return 'Back To Recruiting Offers';
    if (recruitingOfferDraftReturnScreen === 'recruitingPursuit') return 'Back To Recruiting Pursuit';
    if (recruitingOfferDraftReturnScreen === 'recruitingBoard') return 'Back To Recruiting Board';
    return 'Back To Offer Queue';
  }

  function openRecruitProfile(recruitId, returnScreen = 'recruiting') {
    setSelectedRecruitId(recruitId);
    setRecruitProfileReturnScreen(returnScreen || 'recruiting');
    setCareerStatusMessage(null);
    setScreen('recruitProfile');
  }

  function openRecruitingOfferDraft(recruitId, returnScreen = 'offerQueue') {
    setSelectedRecruitId(recruitId);
    setRecruitingOfferDraftReturnScreen(returnScreen || 'offerQueue');
    setCareerStatusMessage(null);
    setScreen('recruitingOfferDraft');
  }

  async function continueFromPostGameRecap() {
    if (!careerSave) {
      setScreen('dashboard');
      return;
    }

    const completedCurrentWeekGame = require('./src/engine/scheduleEngine').getCompletedGameResultForWeek(careerSave, careerSave.state.week);
    const shouldAdvanceWeek = Boolean(completedCurrentWeekGame && completedCurrentWeekGame.gameId === selectedCompletedGameId);

    if (!shouldAdvanceWeek) {
      setCareerStatusMessage(null);
      setScreen('dashboard');
      return;
    }

    const result = getAdvanceWeek()(careerSave);
    if (!result.ok || !result.nextCareerSave) {
      setCareerStatusMessage(result.message);
      setScreen('dashboard');
      return;
    }

    await persistCareer(result.nextCareerSave, result.message);
    setSelectedCompletedGameId(null);
    setScreen('dashboard');
  }

  if (isBootstrapping) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#08080A" />
        <NativeLoadingView />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#08080A" />

      {screen === 'legacy' ? (() => {
        const LegacyPrototypeScreen = getLegacyPrototypeScreen();
        return (
          <LegacyPrototypeScreen
            onBack={() => {
              setScreen(legacyReturnScreen);
            }}
          />
        );
      })() : null}

      {screen === 'menu' ? (
        <MainMenuScreen
          hasContinueSave={hasContinueSave}
          onContinue={openContinue}
          onNewGame={() => {
            setCareerSave(null);
            setDraft(null);
            setSelectedSlotId(null);
            setMenuStatusMessage(null);
            setContractStatusMessage(null);
            setCareerStatusMessage(null);
            setScreen('newCoach');
          }}
          onOpenLoadCareer={() => {
            setMenuStatusMessage(null);
            setScreen('loadCareer');
          }}
          onOpenSettings={() => {
            setMenuStatusMessage(null);
            setScreen('settings');
          }}
          onOpenLegacyPrototype={() => {
            setMenuStatusMessage(null);
            setLegacyReturnScreen('menu');
            setScreen('legacy');
          }}
          statusMessage={menuStatusMessage}
        />
      ) : null}

      {screen === 'loadCareer' ? (() => {
        const LoadCareerScreen = getLoadCareerScreen();
        return (
          <LoadCareerScreen
            slots={saveStore.slots}
            onBack={() => setScreen('menu')}
            onOpenSlot={(slotId) => {
              openSaveSlot(slotId);
            }}
            statusMessage={menuStatusMessage}
          />
        );
      })() : null}

      {screen === 'settings' ? (() => {
        const SettingsScreen = getSettingsScreen();
        return <SettingsScreen onBack={() => setScreen('menu')} statusMessage={menuStatusMessage} />;
      })() : null}

      {screen === 'newCoach' ? (
        <NewCoachScreen
          initialValues={
            draft?.coach
              ? {
                  firstName: draft.coach.firstName || '',
                  lastName: draft.coach.lastName || '',
                  age: draft.coach.age,
                  nationality: draft.coach.nationality || '',
                }
              : undefined
          }
          onBack={() => returnToMenu()}
          onNext={(profile) => {
            const coach = createCoachFromProfile(profile);
            setDraft(createCareerDraftFromCoach(coach));
            setScreen('preferences');
          }}
        />
      ) : null}

      {screen === 'preferences' && draft ? (
        <CoachPreferencesScreen
          draft={draft}
          onBack={() => setScreen('newCoach')}
          onNext={async ({ offensiveScheme, defensiveScheme }) => {
            const nextDraft = withCoachPreferences(draft, offensiveScheme, defensiveScheme);
            setDraft(nextDraft);
            setContractStatusMessage(null);
            await routeDraftToNextStep(nextDraft);
          }}
        />
      ) : null}

      {screen === 'contractOffers' && draft ? (() => {
        const ContractOffersScreen = getContractOffersScreen();
        return (
          <ContractOffersScreen
            draft={draft}
            onBack={() => {
              returnToMenu();
            }}
            onAccept={async (offerId) => {
              const acceptedOffer = (draft.contractOffers || []).find((offer) => offer.id === offerId);
              if (!acceptedOffer) {
                setContractStatusMessage('The selected contract could not be found.');
                return;
              }
              const nextDraft = acceptCoachContractOffer(draft, offerId);
              const slotId = selectedSlotId || getPreferredDraftSlotId(saveStore);
              const nextCareerSave = getCreateCareerSaveFromAcceptedContract()(nextDraft, acceptedOffer, slotId);
              const saved = await persistCareer(
                nextCareerSave,
                'Contract accepted. Career save created. Native dashboard is ready.',
              );
              if (saved) {
                setDraft(null);
                setScreen('dashboard');
              }
            }}
            statusMessage={contractStatusMessage}
          />
        );
      })() : null}

      {screen === 'dashboard' && careerSave ? (() => {
        const CareerDashboardScreen = getCareerDashboardScreen();
        return (
          <CareerDashboardScreen
            careerSave={careerSave}
            onOpenLeagueTable={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('leagueTable', 'dashboard');
            }}
            onOpenWeeklyRoundup={() => {
              const roundupTarget = require('./src/engine/weeklyRoundupEngine').getLatestCompletedRoundupTarget(careerSave);
              if (!roundupTarget) {
                setCareerStatusMessage('No completed league roundup is available yet.');
                return;
              }
              setSelectedRoundupTarget(roundupTarget);
              setCareerStatusMessage(null);
              openScreenWithBack('weeklyRoundup', 'dashboard');
            }}
            onOpenPostGameRecap={(gameId) => {
              setSelectedCompletedGameId(gameId);
              setCareerStatusMessage(null);
              openScreenWithBack('postGameRecap', 'dashboard');
            }}
            onOpenGameHistory={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('gameHistory', 'dashboard');
            }}
            onOpenTeamRoster={() => {
              setCareerStatusMessage(null);
              setTeamHubTab('roster');
              setScreen('roster');
            }}
            onOpenRotation={() => {
              setCareerStatusMessage(null);
              setTeamHubTab('rotation');
              setScreen('rotation');
            }}
            onOpenTeamStats={() => {
              setCareerStatusMessage(null);
              setTeamHubTab('stats');
              setScreen('roster');
            }}
            onOpenLineupAnalysis={() => {
              setCareerStatusMessage(null);
              setScreen('lineupAnalysis');
            }}
            onOpenDevelopmentPreview={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('developmentPreview', 'dashboard');
            }}
            onOpenRecruiting={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruiting');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenRecruitingBoard={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruitingBoard');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenRecruitingPursuit={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruitingPursuit');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenOfferQueue={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('offerQueue');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenRecruitingOffers={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruitingOffers');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenWeeklySummary={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('weekly', 'dashboard');
            }}
            onOpenScheduledGameDetails={() => {
              setCareerStatusMessage(null);
              setScreen('scheduledGame');
            }}
            onOpenPlayerProfile={(playerId) => {
              setSelectedPlayerId(playerId);
              setPlayerProfileReturnScreen('dashboard');
              setCareerStatusMessage(null);
              setScreen('playerProfile');
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('dashboard');
              setScreen('legacy');
            }}
            onReturnToMenu={() => returnToMenu()}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'roster' && careerSave ? (() => {
        const TeamHubScreen = getTeamHubScreen();
        return (
          <TeamHubScreen
            careerSave={careerSave}
            initialTab={teamHubTab}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenPlayerProfile={(playerId) => {
              setSelectedPlayerId(playerId);
              setPlayerProfileReturnScreen('roster');
              setCareerStatusMessage(null);
              setScreen('playerProfile');
            }}
            onOpenWeeklySummary={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('weekly', 'roster');
            }}
            onOpenRecruiting={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruiting');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => { openScreen(); });
                return;
              }
              openScreen();
            }}
            onOpenLeagueTable={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('leagueTable', 'roster');
            }}
            onCareerSaveChange={(nextCareerSave) => {
              setCareerStatusMessage(null);
              stageCareerSave(nextCareerSave);
            }}
            onSaveRotation={async (nextCareerSave) => persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
            onOpenDevelopmentPreview={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('developmentPreview', 'roster');
            }}
            onOpenRotationManager={() => {
              setCareerStatusMessage(null);
              setTeamHubTab('rotation');
              setScreen('rotationManager');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'teamStats' && careerSave ? (() => {
        const TeamHubScreen = getTeamHubScreen();
        return (
          <TeamHubScreen
            careerSave={careerSave}
            onOpenPlayerProfile={(playerId) => {
              setSelectedPlayerId(playerId);
              setPlayerProfileReturnScreen('teamStats');
              setCareerStatusMessage(null);
              setScreen('playerProfile');
            }}
            initialTab="stats"
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenWeeklySummary={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('weekly', 'teamStats');
            }}
            onOpenRecruiting={() => {
              void openRecruitingScreen('recruiting');
            }}
            onOpenLeagueTable={() => openScreenWithBack('leagueTable', 'teamStats')}
            onCareerSaveChange={(nextCareerSave) => {
              setCareerStatusMessage(null);
              stageCareerSave(nextCareerSave);
            }}
            onSaveRotation={async (nextCareerSave) => persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
            onOpenDevelopmentPreview={() => openScreenWithBack('developmentPreview', 'teamStats')}
            onOpenRotationManager={() => {
              setTeamHubTab('stats');
              setScreen('rotationManager');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'playerProfile' && careerSave ? (() => {
        const PlayerProfileScreen = getPlayerProfileScreen();
        return (
          <PlayerProfileScreen
            careerSave={careerSave}
            playerId={selectedPlayerId}
            backLabel={
              playerProfileReturnScreen === 'teamStats'
                ? 'Back To Team Stats'
                : playerProfileReturnScreen === 'dashboard'
                  ? 'Back To Dashboard'
                  : playerProfileReturnScreen === 'developmentPreview'
                    ? 'Back To Development Preview'
                    : 'Back To Team Roster'
            }
            onBack={() => setScreen(playerProfileReturnScreen)}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenDevelopmentPreview={() => {
              setCareerStatusMessage(null);
              setScreen('developmentPreview');
            }}
            onOpenPostGameRecap={(gameId) => {
              setSelectedCompletedGameId(gameId);
              setCareerStatusMessage(null);
              setScreen('postGameRecap');
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('playerProfile');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'developmentPreview' && careerSave ? (() => {
        const DevelopmentPreviewScreen = getDevelopmentPreviewScreen();
        return (
          <DevelopmentPreviewScreen
            careerSave={careerSave}
            onBackToDashboard={() => returnToPreviousScreen('dashboard')}
            onBackToRoster={() => returnToPreviousScreen('roster')}
            onOpenPlayerProfile={(playerId) => {
              setSelectedPlayerId(playerId);
              setPlayerProfileReturnScreen('developmentPreview');
              setCareerStatusMessage(null);
              setScreen('playerProfile');
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('developmentPreview');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'recruiting' && careerSave ? (() => {
        const RecruitingScreen = getRecruitingScreen();
        return (
          <RecruitingScreen
            careerSave={careerSave}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeam={() => setScreen('roster')}
            onOpenWeek={() => setScreen('weekly')}
            onOpenLeague={() => openScreenWithBack('leagueTable', 'recruiting')}
            onOpenScouts={() => {
              setCareerStatusMessage(null);
              setScreen('scouts');
            }}
            onOpenAssignments={() => {
              setCareerStatusMessage(null);
              setScreen('assignments');
            }}
            onOpenDiscoveredPlayers={() => {
              setCareerStatusMessage(null);
              setScreen('discoveredPlayers');
            }}
            onOpenRecruitProfile={(recruitId) => {
              openRecruitProfile(recruitId, 'recruiting');
            }}
            onOpenRecruitingBoard={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruitingBoard');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenRecruitingPursuit={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruitingPursuit');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenOfferQueue={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('offerQueue');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenRecruitingOffers={() => {
              const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
              const openScreen = () => {
                setCareerStatusMessage(result.didGenerate ? result.message : null);
                setScreen('recruitingOffers');
              };
              if (result.didGenerate && result.nextCareerSave !== careerSave) {
                void persistCareer(result.nextCareerSave, result.message).then(() => {
                  openScreen();
                });
                return;
              }
              openScreen();
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('recruiting');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'recruitProfile' && careerSave ? (() => {
        const RecruitProfileScreen = getRecruitProfileScreen();
        return (
          <RecruitProfileScreen
            careerSave={careerSave}
            recruitId={selectedRecruitId}
            onBack={() => setScreen(recruitProfileReturnScreen || 'recruiting')}
            backButtonLabel={getRecruitProfileBackLabel()}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenRecruitingBoard={() => setScreen('recruitingBoard')}
            onOpenRecruitingPursuit={() => setScreen('recruitingPursuit')}
            onOpenRecruitingOffers={() => setScreen('recruitingOffers')}
            onOpenOfferQueue={() => setScreen('offerQueue')}
            onOpenOfferDraft={(recruitId) => openRecruitingOfferDraft(recruitId, 'recruitProfile')}
            onToggleWatchlist={async (recruitId) => {
              const nextCareerSave = toggleRecruitWatchlist(careerSave, recruitId);
              await persistCareer(nextCareerSave, 'Recruit watchlist updated.');
            }}
            onScoutMore={async (recruitId) => {
              const result = require('./src/engine/scoutingProgressionEngine').scoutRecruit(careerSave, recruitId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onStartRecruiting={async (recruitId) => {
              const result = require('./src/engine/recruitingContactEngine').startRecruitingContact(careerSave, recruitId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onContactRecruit={async (recruitId) => {
              const result = require('./src/engine/recruitingContactEngine').contactRecruit(careerSave, recruitId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onAddToOfferQueue={async (recruitId) => {
              const nextCareerSave = require('./src/engine/recruitingOfferQueueEngine').addRecruitToOfferQueue(careerSave, recruitId);
              if (nextCareerSave === careerSave) {
                setCareerStatusMessage('This recruit is not ready for the offer queue yet.');
                return;
              }
              await persistCareer(nextCareerSave, 'Recruit added to the offer preparation queue.');
            }}
            onRemoveFromOfferQueue={async (recruitId) => {
              const nextCareerSave = require('./src/engine/recruitingOfferQueueEngine').removeRecruitFromOfferQueue(careerSave, recruitId);
              await persistCareer(nextCareerSave, 'Recruit removed from the offer preparation queue.');
            }}
            onSendOffer={async (offerId) => {
              const result = require('./src/engine/recruitingOfferEngine').sendPreparedOffer(careerSave, offerId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onShowPlaceholderMessage={(message) => {
              setCareerStatusMessage(message);
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('recruitProfile');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'recruitingBoard' && careerSave ? (() => {
        const RecruitingBoardScreen = getRecruitingBoardScreen();
        return (
          <RecruitingBoardScreen
            careerSave={careerSave}
            onBackToRecruiting={() => setScreen('recruiting')}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenRecruitingPursuit={() => setScreen('recruitingPursuit')}
            onOpenOfferQueue={() => setScreen('offerQueue')}
            onOpenRecruitingOffers={() => setScreen('recruitingOffers')}
            onOpenRecruitProfile={(recruitId) => {
              openRecruitProfile(recruitId, 'recruitingBoard');
            }}
            onUpdatePriority={async (recruitId, priority) => {
              const nextCareerSave = require('./src/engine/recruitingBoardEngine').updateRecruitBoardPriority(careerSave, recruitId, priority);
              await persistCareer(nextCareerSave, `Recruit board priority updated to ${priority.toLowerCase()}.`);
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('recruitingBoard');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'recruitingPursuit' && careerSave ? (() => {
        const RecruitingPursuitScreen = getRecruitingPursuitScreen();
        return (
          <RecruitingPursuitScreen
            careerSave={careerSave}
            onBackToRecruiting={() => setScreen('recruiting')}
            onOpenRecruitingBoard={() => setScreen('recruitingBoard')}
            onOpenOfferQueue={() => setScreen('offerQueue')}
            onOpenRecruitingOffers={() => setScreen('recruitingOffers')}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenRecruitProfile={(recruitId) => {
              openRecruitProfile(recruitId, 'recruitingPursuit');
            }}
            onAddToOfferQueue={async (recruitId) => {
              const nextCareerSave = require('./src/engine/recruitingOfferQueueEngine').addRecruitToOfferQueue(careerSave, recruitId);
              if (nextCareerSave === careerSave) {
                setCareerStatusMessage('This recruit is not ready for the offer queue yet.');
                return;
              }
              await persistCareer(nextCareerSave, 'Recruit added to the offer preparation queue.');
            }}
            onRemoveFromOfferQueue={async (recruitId) => {
              const nextCareerSave = require('./src/engine/recruitingOfferQueueEngine').removeRecruitFromOfferQueue(careerSave, recruitId);
              await persistCareer(nextCareerSave, 'Recruit removed from the offer preparation queue.');
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('recruitingPursuit');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'offerQueue' && careerSave ? (() => {
        const RecruitingOfferQueueScreen = getRecruitingOfferQueueScreen();
        return (
          <RecruitingOfferQueueScreen
            careerSave={careerSave}
            onBackToRecruiting={() => setScreen('recruiting')}
            onOpenRecruitingPursuit={() => setScreen('recruitingPursuit')}
            onOpenRecruitingBoard={() => setScreen('recruitingBoard')}
            onOpenRecruitingOffers={() => setScreen('recruitingOffers')}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenRecruitProfile={(recruitId) => {
              openRecruitProfile(recruitId, 'offerQueue');
            }}
            onOpenOfferDraft={(recruitId) => openRecruitingOfferDraft(recruitId, 'offerQueue')}
            onRemoveRecruit={async (recruitId) => {
              const nextCareerSave = require('./src/engine/recruitingOfferQueueEngine').removeRecruitFromOfferQueue(careerSave, recruitId);
              await persistCareer(nextCareerSave, 'Recruit removed from the offer preparation queue.');
            }}
            onUpdatePriority={async (recruitId, priority) => {
              const nextCareerSave = require('./src/engine/recruitingOfferQueueEngine').updateOfferQueuePriority(careerSave, recruitId, priority);
              await persistCareer(nextCareerSave, `Offer queue priority updated to ${priority.toLowerCase()}.`);
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('offerQueue');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'recruitingOffers' && careerSave ? (() => {
        const RecruitingOffersScreen = getRecruitingOffersScreen();
        return (
          <RecruitingOffersScreen
            careerSave={careerSave}
            onBackToRecruiting={() => setScreen('recruiting')}
            onOpenOfferQueue={() => setScreen('offerQueue')}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenOfferDraft={(recruitId) => {
              openRecruitingOfferDraft(recruitId, 'recruitingOffers');
            }}
            onOpenRecruitProfile={(recruitId) => {
              openRecruitProfile(recruitId, 'recruitingOffers');
            }}
            onSendOffer={async (offerId) => {
              const result = require('./src/engine/recruitingOfferEngine').sendPreparedOffer(careerSave, offerId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onFollowUpOffer={async (offerId, type) => {
              const result = require('./src/engine/recruitingOfferFollowUpEngine').followUpOffer(careerSave, offerId, type);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('recruitingOffers');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'recruitingOfferDraft' && careerSave ? (() => {
        const RecruitingOfferDraftScreen = getRecruitingOfferDraftScreen();
        return (
          <RecruitingOfferDraftScreen
            careerSave={careerSave}
            recruitId={selectedRecruitId}
            onBack={() => setScreen(recruitingOfferDraftReturnScreen || 'offerQueue')}
            backButtonLabel={getRecruitingOfferDraftBackLabel()}
            onOpenRecruitProfile={(recruitId) => {
              openRecruitProfile(recruitId, 'recruitingOfferDraft');
            }}
            onOpenRecruitingOffers={() => setScreen('recruitingOffers')}
            onSaveDraft={async (recruitId, input) => {
              const result = require('./src/engine/recruitingOfferEngine').createDraftOffer(careerSave, recruitId, input);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onUpdateDraft={async (offerId, input) => {
              const result = require('./src/engine/recruitingOfferEngine').updateDraftOffer(careerSave, offerId, input);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onMarkPrepared={async (offerId) => {
              const result = require('./src/engine/recruitingOfferEngine').markOfferPrepared(careerSave, offerId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onSendOffer={async (offerId) => {
              const result = require('./src/engine/recruitingOfferEngine').sendPreparedOffer(careerSave, offerId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onWithdrawOffer={async (offerId) => {
              const result = require('./src/engine/recruitingOfferEngine').withdrawOffer(careerSave, offerId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onFollowUpOffer={async (offerId, type) => {
              const result = require('./src/engine/recruitingOfferFollowUpEngine').followUpOffer(careerSave, offerId, type);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('recruitingOfferDraft');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'lineupAnalysis' && careerSave ? (() => {
        const TeamHubScreen = getTeamHubScreen();
        return (
          <TeamHubScreen
            careerSave={careerSave}
            initialTab="lineup"
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenPlayerProfile={(playerId) => {
              setSelectedPlayerId(playerId);
              setPlayerProfileReturnScreen('lineupAnalysis');
              setCareerStatusMessage(null);
              setScreen('playerProfile');
            }}
            onOpenWeeklySummary={() => setScreen('weekly')}
            onOpenRecruiting={() => {
              void openRecruitingScreen('recruiting');
            }}
            onOpenLeagueTable={() => openScreenWithBack('leagueTable', 'lineupAnalysis')}
            onCareerSaveChange={(nextCareerSave) => {
              setCareerStatusMessage(null);
              stageCareerSave(nextCareerSave);
            }}
            onSaveRotation={async (nextCareerSave) => persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
            onOpenDevelopmentPreview={() => setScreen('developmentPreview')}
            onOpenRotationManager={() => setScreen('rotationManager')}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'scouts' && careerSave ? (() => {
        const ScoutsScreen = getScoutsScreen();
        return (
          <ScoutsScreen
            careerSave={careerSave}
            onBackToScouting={() => setScreen('recruiting')}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeam={() => setScreen('roster')}
            onOpenWeek={() => setScreen('weekly')}
            onOpenLeague={() => openScreenWithBack('leagueTable', 'scouts')}
            onHireScout={async (scoutId) => {
              const result = require('./src/engine/scoutAssignmentEngine').hireScout(careerSave, scoutId);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'assignments' && careerSave ? (() => {
        const ScoutAssignmentsScreen = getScoutAssignmentsScreen();
        return (
          <ScoutAssignmentsScreen
            careerSave={careerSave}
            onBackToScouting={() => setScreen('recruiting')}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeam={() => setScreen('roster')}
            onOpenWeek={() => setScreen('weekly')}
            onOpenLeague={() => openScreenWithBack('leagueTable', 'assignments')}
            onCreateAssignment={async (scoutId, region, targetType) => {
              const result = require('./src/engine/scoutAssignmentEngine').createScoutingAssignment(careerSave, scoutId, region, targetType);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'discoveredPlayers' && careerSave ? (() => {
        const DiscoveredPlayersScreen = getDiscoveredPlayersScreen();
        return (
          <DiscoveredPlayersScreen
            careerSave={careerSave}
            onBackToScouting={() => setScreen('recruiting')}
            onOpenRecruitProfile={(recruitId) => openRecruitProfile(recruitId, 'recruiting')}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeam={() => setScreen('roster')}
            onOpenWeek={() => setScreen('weekly')}
            onOpenScouting={() => setScreen('recruiting')}
            onOpenLeague={() => openScreenWithBack('leagueTable', 'discoveredPlayers')}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'rotation' && careerSave ? (() => {
        const RotationScreen = getRotationScreen();
        return (
          <RotationScreen
            careerSave={careerSave}
            onBackToRoster={() => {
              setTeamHubTab('rotation');
              setScreen('roster');
            }}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenLineupAnalysis={() => setScreen('lineupAnalysis')}
            onCareerSaveChange={(nextCareerSave) => {
              setCareerStatusMessage(null);
              stageCareerSave(nextCareerSave);
            }}
            onSaveRotation={async (nextCareerSave) => persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'rotationManager' && careerSave ? (() => {
        const RotationScreen = getRotationScreen();
        return (
          <RotationScreen
            careerSave={careerSave}
            onBackToRoster={() => setScreen('roster')}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenLineupAnalysis={() => setScreen('lineupAnalysis')}
            onCareerSaveChange={(nextCareerSave) => {
              setCareerStatusMessage(null);
              stageCareerSave(nextCareerSave);
            }}
            onSaveRotation={async (nextCareerSave) => persistCareer(nextCareerSave, 'Rotation saved to the active career.')}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'weekly' && careerSave ? (() => {
        const WeeklySummaryScreen = getWeeklySummaryScreen();
        return (
          <WeeklySummaryScreen
            careerSave={careerSave}
            onBackToDashboard={() => returnToPreviousScreen('dashboard')}
            onOpenGameHistory={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('gameHistory', 'weekly');
            }}
            onOpenLeagueTable={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('leagueTable', 'weekly');
            }}
            onOpenWeeklyRoundup={() => {
              const roundupTarget = require('./src/engine/weeklyRoundupEngine').getPreferredWeeklyRoundupTarget(careerSave);
              if (!roundupTarget) {
                setCareerStatusMessage('No completed league roundup is available yet.');
                return;
              }
              setSelectedRoundupTarget(roundupTarget);
              setCareerStatusMessage(null);
              setBackReturnScreen('weekly');
              setScreen('weeklyRoundup');
            }}
            onOpenLatestRecap={() => {
              const latestCompletedGame = require('./src/engine/gameHistoryEngine').getLatestSelectedTeamGameHistoryEntry(careerSave);
              if (!latestCompletedGame) {
                setCareerStatusMessage('No completed recap is available yet.');
                return;
              }
              setSelectedCompletedGameId(latestCompletedGame.gameId);
              setCareerStatusMessage(null);
              setBackReturnScreen('weekly');
              setScreen('postGameRecap');
            }}
            onOpenRecruitingBoard={() => {
              setCareerStatusMessage(null);
              void openRecruitingScreen('recruiting');
            }}
            onOpenTeamRoster={() => {
              setCareerStatusMessage(null);
              setTeamHubTab('roster');
              setScreen('roster');
            }}
            onOpenRotation={() => {
              setCareerStatusMessage(null);
              setTeamHubTab('rotation');
              setScreen('rotation');
            }}
            onOpenScheduledGameDetails={() => {
              setCareerStatusMessage(null);
              setScreen('scheduledGame');
            }}
            onAdvanceWeek={async () => {
              const result = getAdvanceWeek()(careerSave);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('weekly');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'leagueTable' && careerSave ? (() => {
        const LeagueTableScreen = getLeagueTableScreen();
        return (
          <LeagueTableScreen
            careerSave={careerSave}
            onBackToDashboard={() => {
              const target = backReturnScreen && backReturnScreen !== 'leagueTable' ? backReturnScreen : 'dashboard';
              setScreen(target);
            }}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeam={() => {
              setTeamHubTab('roster');
              setScreen('roster');
            }}
            onOpenWeek={() => openScreenWithBack('weekly', 'leagueTable')}
            onOpenRecruiting={() => {
              void openRecruitingScreen('recruiting');
            }}
            onOpenLatestRoundup={() => {
              const roundupTarget = require('./src/engine/weeklyRoundupEngine').getLatestCompletedRoundupTarget(careerSave);
              if (!roundupTarget) {
                setCareerStatusMessage('No completed league roundup is available yet.');
                return;
              }
              setSelectedRoundupTarget(roundupTarget);
              setCareerStatusMessage(null);
              setBackReturnScreen('leagueTable');
              setScreen('weeklyRoundup');
            }}
            onOpenGameHistory={() => {
              setCareerStatusMessage(null);
              openScreenWithBack('gameHistory', 'leagueTable');
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('leagueTable');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'weeklyRoundup' && careerSave ? (() => {
        const WeeklyRoundupScreen = getWeeklyRoundupScreen();
        return (
          <WeeklyRoundupScreen
            careerSave={careerSave}
            target={selectedRoundupTarget}
            onBackToWeeklySummary={() => setScreen('weekly')}
            onBackToDashboard={() => setScreen('dashboard')}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeam={() => {
              setTeamHubTab('roster');
              setScreen('roster');
            }}
            onOpenWeek={() => openScreenWithBack('weekly', 'weeklyRoundup')}
            onOpenRecruiting={() => {
              void openRecruitingScreen('recruiting');
            }}
            onOpenLeagueTable={() => openScreenWithBack('leagueTable', 'weeklyRoundup')}
            onOpenSelectedRecap={(gameId) => {
              setSelectedCompletedGameId(gameId);
              setCareerStatusMessage(null);
              setScreen('postGameRecap');
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('weeklyRoundup');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'scheduledGame' && careerSave ? (() => {
        const ScheduledGameDetailsScreen = getScheduledGameDetailsScreen();
        return (
          <ScheduledGameDetailsScreen
            careerSave={careerSave}
            onBackToWeeklySummary={() => setScreen('weekly')}
            onOpenPostGameRecap={() => {
              const completedGame = require('./src/engine/scheduleEngine').getCompletedGameResultForWeek(careerSave, careerSave.state.week);
              if (!completedGame) {
                setCareerStatusMessage('No completed game recap is available for this week yet.');
                return;
              }
              setSelectedCompletedGameId(completedGame.gameId);
              setCareerStatusMessage(null);
              setScreen('postGameRecap');
            }}
            onAdvanceWeek={async () => {
              const result = getAdvanceWeek()(careerSave);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return;
              }
              await persistCareer(result.nextCareerSave, result.message);
            }}
            onSaveGamePlan={async (gamePlan) => {
              let nextCareerSave = updateCareerSaveSelectedGamePlan(careerSave, gamePlan);
              if (nextCareerSave === careerSave) {
                const weeklyEngine = require('./src/engine/weeklySimulationEngine');
                const careerStore = require('./src/state/careerStore');
                const seededWeeklyContext = weeklyEngine.buildWeeklyContextSnapshot(careerSave, careerSave.state.week);
                nextCareerSave = careerStore.updateCareerSaveWeeklyContext(careerSave, {
                  ...seededWeeklyContext,
                  selectedGamePlan: gamePlan,
                });
              }
              return persistCareer(nextCareerSave, 'Game plan saved for the current week.');
            }}
            onOpenSimulateGame={() => setScreen('simulateGame')}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeamHub={() => setScreen('roster')}
            onOpenRecruiting={() => {
              void openRecruitingScreen('recruiting');
            }}
            onOpenLeagueTable={() => openScreenWithBack('leagueTable', 'scheduledGame')}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'simulateGame' && careerSave ? (() => {
        const SimulateGameScreen = getSimulateGameScreen();
        return (
          <SimulateGameScreen
            careerSave={careerSave}
            onBackToPrepareGame={() => setScreen('scheduledGame')}
            onBackToWeeklySummary={() => setScreen('weekly')}
            onSimulateGame={async () => {
              const result = getSimulateSimpleScheduledGame()(careerSave);
              if (!result.ok || !result.nextCareerSave) {
                setCareerStatusMessage(result.message);
                return result;
              }
              await persistCareer(result.nextCareerSave, result.message);
              return result;
            }}
            onOpenPostGameRecap={() => {
              const completedGame = require('./src/engine/scheduleEngine').getCompletedGameResultForWeek(careerSave, careerSave.state.week);
              if (!completedGame) {
                setCareerStatusMessage('No completed game recap is available for this week yet.');
                return;
              }
              setSelectedCompletedGameId(completedGame.gameId);
              setCareerStatusMessage(null);
              setScreen('postGameRecap');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'gameHistory' && careerSave ? (() => {
        const GameHistoryScreen = getGameHistoryScreen();
        return (
          <GameHistoryScreen
            careerSave={careerSave}
            onBackToDashboard={() => {
              const target = backReturnScreen && backReturnScreen !== 'gameHistory' ? backReturnScreen : 'dashboard';
              setScreen(target);
            }}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenTeam={() => {
              setTeamHubTab('roster');
              setScreen('roster');
            }}
            onOpenWeek={() => openScreenWithBack('weekly', 'gameHistory')}
            onOpenRecruiting={() => {
              void openRecruitingScreen('recruiting');
            }}
            onOpenLeague={() => openScreenWithBack('leagueTable', 'gameHistory')}
            onOpenRecap={(gameId) => {
              setSelectedCompletedGameId(gameId);
              setCareerStatusMessage(null);
              setScreen('postGameRecap');
            }}
            onOpenLegacyPrototype={() => {
              setLegacyReturnScreen('gameHistory');
              setScreen('legacy');
            }}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}

      {screen === 'postGameRecap' && careerSave ? (() => {
        const PostGameRecapScreen = getPostGameRecapScreen();
        return (
          <PostGameRecapScreen
            careerSave={careerSave}
            gameId={selectedCompletedGameId}
            onContinue={continueFromPostGameRecap}
            statusMessage={careerStatusMessage}
          />
        );
      })() : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08080A',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#08080A',
    gap: 12,
  },
  loadingText: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '700',
  },
  bootProbe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#08080A',
    gap: 12,
  },
  bootProbeTitle: {
    color: '#E76A33',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  bootProbeBody: {
    color: '#F5F5F7',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});
