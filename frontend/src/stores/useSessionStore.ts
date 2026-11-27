import { create } from 'zustand';
import {
  type GetCurrentLoginInformationsOutput,
  sessionService,
} from '@/services/abpServices';

interface SessionState {
  currentLogin: GetCurrentLoginInformationsOutput | null;
  loading: boolean;
  fetchCurrentLoginInformations: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => ({
  currentLogin: null,
  loading: false,

  fetchCurrentLoginInformations: async () => {
    set({ loading: true });
    try {
      const result = await sessionService.getCurrentLoginInformations();
      set({ currentLogin: result });
    } finally {
      set({ loading: false });
    }
  },
}));
