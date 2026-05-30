import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

export type BookViewMode = 'list' | 'grid';
export type BookViewScreen = 'plan' | 'completed';

const STORAGE_KEY = 'bookhunter.viewModes';

type ViewModeState = {
  modes: Record<BookViewScreen, BookViewMode>;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setMode: (screen: BookViewScreen, mode: BookViewMode) => Promise<void>;
};

const defaultModes: Record<BookViewScreen, BookViewMode> = {
  plan: 'list',
  completed: 'list',
};

function parseStored(value: string | null): Record<BookViewScreen, BookViewMode> {
  if (!value) return defaultModes;
  try {
    const parsed = JSON.parse(value) as Partial<Record<BookViewScreen, BookViewMode>>;
    return {
      plan: parsed.plan === 'grid' ? 'grid' : 'list',
      completed: parsed.completed === 'grid' ? 'grid' : 'list',
    };
  } catch {
    return defaultModes;
  }
}

export const useViewModeStore = create<ViewModeState>((set, get) => ({
  modes: defaultModes,
  hydrated: false,
  async hydrate() {
    const stored = await SecureStore.getItemAsync(STORAGE_KEY);
    set({ modes: parseStored(stored), hydrated: true });
  },
  async setMode(screen, mode) {
    const modes = { ...get().modes, [screen]: mode };
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(modes));
    set({ modes });
  },
}));
