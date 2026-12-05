import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { ApiError } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000, gcTime: 24 * 3600e3, refetchOnReconnect: true,
      // Don't hammer the server with 4xx errors; do retry flaky network failures.
      retry: (n, e: any) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && n < 2,
    },
    mutations: { retry: 0 },
  },
});
// React Query follows the app lifecycle and connectivity on native.
onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((s) => setOnline(!!s.isConnected && s.isInternetReachable !== false)));
AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'o2g-cache-v1', throttleTime: 2000 });
// Only public, non-sensitive lists are persisted for offline browsing (rooms, catalogue). Orders, wallet and chats are never written to disk.
export const persistOptions = {
  persister, maxAge: 24 * 3600e3, buster: '1',
  dehydrateOptions: { shouldDehydrateQuery: (q: any) => q.state.status === 'success' && q.meta?.persist === true },
};
export const clearCache = async () => { queryClient.clear(); await persister.removeClient(); };
