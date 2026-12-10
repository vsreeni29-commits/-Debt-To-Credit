import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { toLocalDateTime } from './lib/dates';
import { reducer, withDuePosted, type Action } from './lib/state';
import { emptyData, loadData, saveData } from './lib/storage';
import type { AppData, Settings } from './lib/types';

export function currentTime(): string {
  return toLocalDateTime(new Date());
}

interface Store {
  data: AppData;
  now: string;
  dispatch: (a: Action) => void;
}

const StoreContext = createContext<Store | null>(null);

function initialData(): AppData {
  try {
    return withDuePosted(loadData(window.localStorage), currentTime());
  } catch {
    return emptyData();
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, initialData);
  const [now, setNow] = useState(currentTime);

  // Save every change on this device.
  useEffect(() => {
    saveData(window.localStorage, data);
  }, [data]);

  // Keep the clock moving so recurring payments post on time while the app is open,
  // and catch up straight away when the app comes back to the foreground.
  useEffect(() => {
    const update = () => {
      const t = currentTime();
      setNow(t);
      dispatch({ type: 'tick', now: t });
    };
    const timer = window.setInterval(update, 30_000);
    const onVisible = () => document.visibilityState === 'visible' && update();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const value = useMemo(() => ({ data, now, dispatch }), [data, now]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** Settings are guaranteed once setup is done; screens after setup use this. */
export function useSettings(): Settings {
  const { data } = useStore();
  if (!data.settings) throw new Error('Settings missing');
  return data.settings;
}
