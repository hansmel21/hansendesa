import React, { createContext, useContext } from 'react';

export interface AppContextValue {
  // State
  screen: string;
  backReturnScreen: string;
  teamHubTab: string;
  legacyReturnScreen: string;
  menuStatusMessage: string | null;
  contractStatusMessage: string | null;
  careerStatusMessage: string | null;
  saveStore: any;
  draft: any;
  careerSave: any;
  selectedSlotId: string | null;
  selectedCompletedGameId: string | null;
  selectedRoundupTarget: any;
  selectedPlayerId: string | null;
  selectedRecruitId: string | null;
  selectedPlayoffSeriesId: string | null;
  playerProfileReturnScreen: string;
  recruitProfileReturnScreen: string;
  recruitingOfferDraftReturnScreen: string;
  hasContinueSave: boolean;

  // Setters
  setScreen: (screen: string) => void;
  setBackReturnScreen: (screen: string) => void;
  setTeamHubTab: (tab: string) => void;
  setLegacyReturnScreen: (screen: string) => void;
  setMenuStatusMessage: (msg: string | null) => void;
  setContractStatusMessage: (msg: string | null) => void;
  setCareerStatusMessage: (msg: string | null) => void;
  setSaveStore: (store: any) => void;
  setDraft: (draft: any) => void;
  setCareerSave: (save: any) => void;
  setSelectedSlotId: (id: string | null) => void;
  setSelectedCompletedGameId: (id: string | null) => void;
  setSelectedRoundupTarget: (target: any) => void;
  setSelectedPlayerId: (id: string | null) => void;
  setSelectedRecruitId: (id: string | null) => void;
  setSelectedPlayoffSeriesId: (id: string | null) => void;
  setPlayerProfileReturnScreen: (screen: string) => void;
  setRecruitProfileReturnScreen: (screen: string) => void;
  setRecruitingOfferDraftReturnScreen: (screen: string) => void;

  // Functions
  persistCareer: (nextCareerSave: any, successMessage?: string | null) => Promise<boolean>;
  stageCareerSave: (nextCareerSave: any) => void;
  persistDraft: (nextDraft: any, slotId: string, successMessage?: string | null) => Promise<boolean>;
  returnToMenu: (message?: string | null) => void;
  openSaveSlot: (slotId: string, navigate: (screen: string) => void) => void;
  openContinue: (navigate: (screen: string) => void) => void;
  openRecruitingScreen: (targetScreen?: string) => Promise<void>;
  openRecruitProfile: (recruitId: string, returnScreen?: string) => void;
  openRecruitingOfferDraft: (recruitId: string, returnScreen?: string) => void;
  continueFromPostGameRecap: (navigate: (screen: string) => void) => Promise<void>;
  routeDraftToNextStep: (nextDraft: any, preferredSlotId?: string | null, navigate?: (screen: string) => void) => Promise<void>;
  getRecruitProfileBackLabel: () => string;
  getRecruitingOfferDraftBackLabel: () => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used within AppContext.Provider');
  }
  return ctx;
}

export default AppContext;
