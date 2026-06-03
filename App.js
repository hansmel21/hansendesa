import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableScreens } from 'react-native-screens';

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

import AppContext from './src/navigation/AppContext';
import AppNavigator from './src/navigation/AppNavigator';

enableScreens();

const navigationRef = createNavigationContainerRef();

function navigateTo(screen) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(screen);
  }
}

function NativeLoadingView() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color="#E76A33" />
      <Text style={styles.loadingText}>Loading Liga Endesa Manager...</Text>
    </View>
  );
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

export default function App() {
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
  const [selectedPlayoffSeriesId, setSelectedPlayoffSeriesId] = useState(null);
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
    navigateTo('menu');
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

  async function routeDraftToNextStep(nextDraft, preferredSlotId = null, navigate) {
    const slotId = preferredSlotId || selectedSlotId || getPreferredDraftSlotId(saveStore);
    const saved = await persistDraft(nextDraft, slotId);
    if (!saved) return;

    const nav = navigate || ((s) => navigateTo(s));

    if (nextDraft.contractOffers?.length) {
      nav('contractOffers');
      return;
    }
    if (nextDraft.preferredOffensiveScheme && nextDraft.preferredDefensiveScheme) {
      const offers = getGenerateCoachContractOffers()(nextDraft);
      const draftWithOffers = withCoachContractOffers(nextDraft, offers);
      await persistDraft(draftWithOffers, slotId);
      setDraft(draftWithOffers);
      nav('contractOffers');
      return;
    }
    nav('preferences');
  }

  function openSaveSlot(slotId, navigate) {
    const nav = navigate || ((s) => navigateTo(s));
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
      nav('dashboard');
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
        nav('contractOffers');
      } else if (slot.draft.preferredOffensiveScheme && slot.draft.preferredDefensiveScheme) {
        void routeDraftToNextStep(slot.draft, slot.slotId, nav);
      } else {
        nav('preferences');
      }
      return;
    }

    setMenuStatusMessage('That save slot is empty.');
  }

  function openContinue(navigate) {
    const nav = navigate || ((s) => navigateTo(s));
    const latestSlot = getLatestCareerSlot(saveStore);
    if (!latestSlot) {
      setMenuStatusMessage('No saved career found.');
      return;
    }
    openSaveSlot(latestSlot.slotId, nav);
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
    navigateTo('recruitProfile');
  }

  function openRecruitingOfferDraft(recruitId, returnScreen = 'offerQueue') {
    setSelectedRecruitId(recruitId);
    setRecruitingOfferDraftReturnScreen(returnScreen || 'offerQueue');
    setCareerStatusMessage(null);
    navigateTo('recruitingOfferDraft');
  }

  async function openRecruitingScreen(targetScreen = 'recruiting') {
    if (!careerSave) {
      setCareerStatusMessage('No active career save is loaded.');
      return;
    }
    const result = require('./src/engine/recruitGenerationEngine').ensureRecruitingPool(careerSave);
    if (result.didGenerate && result.nextCareerSave !== careerSave) {
      await persistCareer(result.nextCareerSave, result.message);
    } else {
      setCareerStatusMessage(result.didGenerate ? result.message : null);
    }
    navigateTo(targetScreen);
  }

  async function continueFromPostGameRecap(navigate) {
    const nav = navigate || ((s) => navigateTo(s));
    setCareerStatusMessage(null);
    setSelectedCompletedGameId(null);
    // Advance the week automatically so the user lands ready to prepare the next game
    if (careerSave) {
      const { advanceWeek } = require('./src/engine/weeklySimulationEngine');
      const result = advanceWeek(careerSave);
      if (result.ok && result.nextCareerSave) {
        await persistCareer(result.nextCareerSave, result.message);
        nav('dashboard');
        return;
      }
      // If advance fails (e.g. already at end of season), fall back to dashboard
      setCareerStatusMessage(result.message || null);
    }
    nav('dashboard');
  }

  const contextValue = {
    // State
    screen,
    backReturnScreen,
    teamHubTab,
    legacyReturnScreen,
    menuStatusMessage,
    contractStatusMessage,
    careerStatusMessage,
    saveStore,
    draft,
    careerSave,
    selectedSlotId,
    selectedCompletedGameId,
    selectedRoundupTarget,
    selectedPlayerId,
    selectedRecruitId,
    selectedPlayoffSeriesId,
    playerProfileReturnScreen,
    recruitProfileReturnScreen,
    recruitingOfferDraftReturnScreen,
    hasContinueSave,

    // Setters
    setScreen,
    setBackReturnScreen,
    setTeamHubTab,
    setLegacyReturnScreen,
    setMenuStatusMessage,
    setContractStatusMessage,
    setCareerStatusMessage,
    setSaveStore,
    setDraft,
    setCareerSave,
    setSelectedSlotId,
    setSelectedCompletedGameId,
    setSelectedRoundupTarget,
    setSelectedPlayerId,
    setSelectedRecruitId,
    setSelectedPlayoffSeriesId,
    setPlayerProfileReturnScreen,
    setRecruitProfileReturnScreen,
    setRecruitingOfferDraftReturnScreen,

    // Functions
    persistCareer,
    stageCareerSave,
    persistDraft,
    returnToMenu,
    openSaveSlot,
    openContinue,
    openRecruitingScreen,
    openRecruitProfile,
    openRecruitingOfferDraft,
    continueFromPostGameRecap,
    routeDraftToNextStep,
    getRecruitProfileBackLabel,
    getRecruitingOfferDraftBackLabel,
  };

  if (isBootstrapping) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#08080A" />
        <NativeLoadingView />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppContext.Provider value={contextValue}>
        <NavigationContainer ref={navigationRef}>
          <StatusBar barStyle="light-content" backgroundColor="#08080A" />
          <AppNavigator />
        </NavigationContainer>
      </AppContext.Provider>
    </SafeAreaProvider>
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
});
