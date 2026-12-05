import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

// Store / service logos come from the backend catalogue (GET /catalog), exactly like the website.
export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: () => api('/catalog'), staleTime: 300000, meta: { persist: true } });
}
export function useBrand(name?: string) {
  const q = useCatalog();
  const map = useMemo(() => {
    const m = new Map<string, { logo?: string; icon?: string }>();
    q.data?.categories?.forEach((c: any) => c.products?.forEach((p: any) => m.set(String(p.name).toLowerCase(), { logo: p.logo, icon: p.icon })));
    return m;
  }, [q.data]);
  return map.get(String(name || '').toLowerCase());
}
