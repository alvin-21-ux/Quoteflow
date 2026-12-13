import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEY } from './constants';
import { calculateQuote } from './lib/pricing';
import { buildEmptyData, buildSampleData } from './lib/sampleData';
import { loadData, parseAppData, saveData } from './lib/storage';
import type { AppData, Quote, QuoteDraft, QuoteStatus, Settings } from './types';

interface Store {
  data: AppData;
  createQuote: (draft: QuoteDraft) => Quote;
  updateQuote: (id: string, draft: QuoteDraft) => Quote | null;
  deleteQuote: (id: string) => void;
  setStatus: (id: string, status: QuoteStatus) => void;
  updateSettings: (settings: Settings) => void;
  replaceData: (data: AppData) => void;
  resetToSample: () => void;
  clearQuotes: () => void;
}

const StoreContext = createContext<Store | null>(null);

function initialData(): AppData {
  return loadData() ?? buildSampleData();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(initialData);
  // The ref always holds the latest data so actions can return the saved quote synchronously.
  const ref = useRef<AppData>(data);

  const commit = useCallback((next: AppData) => {
    ref.current = next;
    setData(next);
  }, []);

  // Persist every change to localStorage.
  useEffect(() => {
    saveData(data);
  }, [data]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = parseAppData(JSON.parse(e.newValue));
        if (parsed) {
          ref.current = parsed;
          setData(parsed);
        }
      } catch {
        /* ignore malformed data from another tab */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const store = useMemo<Store>(() => {
    const price = (draft: QuoteDraft, settings: Settings) =>
      calculateQuote(
        {
          service: draft.service,
          bedrooms: draft.bedrooms,
          bathrooms: draft.bathrooms,
          addOns: draft.addOns,
          discountPercent: draft.discountPercent,
        },
        settings,
      );

    return {
      data,

      createQuote(draft) {
        const current = ref.current;
        const priced = price(draft, current.settings);
        const now = new Date().toISOString();
        const number = current.nextNumber;
        const quote: Quote = {
          id: `q_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          number: `QF-${number}`,
          createdAt: now,
          updatedAt: now,
          status: draft.status ?? 'draft',
          customer: { ...draft.customer },
          bedrooms: draft.bedrooms,
          bathrooms: draft.bathrooms,
          service: draft.service,
          addOns: draft.addOns.map((a) => ({ ...a })),
          discountPercent: priced.totals.discountPercent,
          notes: draft.notes,
          preferredDate: draft.preferredDate,
          lineItems: priced.lineItems,
          totals: priced.totals,
        };
        commit({ ...current, quotes: [quote, ...current.quotes], nextNumber: number + 1 });
        return quote;
      },

      updateQuote(id, draft) {
        const current = ref.current;
        const existing = current.quotes.find((q) => q.id === id);
        if (!existing) return null;
        const priced = price(draft, current.settings);
        const updated: Quote = {
          ...existing,
          updatedAt: new Date().toISOString(),
          status: draft.status ?? existing.status,
          customer: { ...draft.customer },
          bedrooms: draft.bedrooms,
          bathrooms: draft.bathrooms,
          service: draft.service,
          addOns: draft.addOns.map((a) => ({ ...a })),
          discountPercent: priced.totals.discountPercent,
          notes: draft.notes,
          preferredDate: draft.preferredDate,
          lineItems: priced.lineItems,
          totals: priced.totals,
        };
        commit({ ...current, quotes: current.quotes.map((q) => (q.id === id ? updated : q)) });
        return updated;
      },

      deleteQuote(id) {
        const current = ref.current;
        commit({ ...current, quotes: current.quotes.filter((q) => q.id !== id) });
      },

      setStatus(id, status) {
        const current = ref.current;
        commit({
          ...current,
          quotes: current.quotes.map((q) =>
            q.id === id ? { ...q, status, updatedAt: new Date().toISOString() } : q,
          ),
        });
      },

      updateSettings(settings) {
        commit({ ...ref.current, settings });
      },

      replaceData(next) {
        commit(next);
      },

      resetToSample() {
        commit(buildSampleData());
      },

      clearQuotes() {
        commit(buildEmptyData(ref.current.settings));
      },
    };
  }, [data, commit]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
