import { useRnsData } from '../context/RnsDataContext';

export function useCommunity() {
  const { clubs, boardMembers, lifeMembers, loading, isPocketBaseLive, refresh } = useRnsData();
  return { clubs, boardMembers, lifeMembers, loading, isPocketBaseLive, refresh };
}
