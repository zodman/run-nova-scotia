import { useRnsData } from '../context/RnsDataContext';

export function useEvents() {
  const { events, loading, isPocketBaseLive, refresh } = useRnsData();
  return { events, loading, isPocketBaseLive, refresh };
}
