import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

export const CREATOR_KEY = ['creator-self'];

/** The signed-in creator's profile, portfolio and packages. */
export function useCreatorData() {
  return useQuery({ queryKey: CREATOR_KEY, queryFn: () => api('/creator/profile') });
}

export function useRefreshCreator() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: CREATOR_KEY }),
    qc.invalidateQueries({ queryKey: ['me'] }),
  ]);
}
