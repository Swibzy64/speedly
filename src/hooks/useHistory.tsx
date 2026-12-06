import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { SpeedTestResult } from '../types/speedtest';
import {
  clearAllHistory,
  deleteHistoryResult,
  getAllHistory,
  saveHistoryResult,
} from '../services/storage';

interface HistoryContextValue {
  results: SpeedTestResult[];
  loading: boolean;
  refresh: () => Promise<void>;
  addResult: (result: SpeedTestResult) => Promise<void>;
  deleteResult: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const HistoryContext = createContext<HistoryContextValue | null>(null);

export const HistoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [results, setResults] = useState<SpeedTestResult[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await getAllHistory();
      setResults(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addResult = useCallback(async (result: SpeedTestResult) => {
    await saveHistoryResult(result);
    setResults((prev) => [result, ...prev.filter((r) => r.id !== result.id)]);
  }, []);

  const deleteResult = useCallback(async (id: string) => {
    await deleteHistoryResult(id);
    setResults((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const clearHistory = useCallback(async () => {
    await clearAllHistory();
    setResults([]);
  }, []);

  return (
    <HistoryContext.Provider value={{ results, loading, refresh, addResult, deleteResult, clearHistory }}>
      {children}
    </HistoryContext.Provider>
  );
};

export function useHistory(): HistoryContextValue {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error('useHistory must be used within HistoryProvider');
  return ctx;
}
