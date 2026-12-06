import { useRnsData } from '../context/RnsDataContext';

export function useSponsors() {
  const { sponsors, loading, isPocketBaseLive, refresh } = useRnsData();
  return { sponsors, loading, isPocketBaseLive, refresh };
}
