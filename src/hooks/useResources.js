import { useRnsData } from '../context/RnsDataContext';

export function useResources() {
  const { resources, loading, isPocketBaseLive, refresh } = useRnsData();
  return {
    ...resources,
    loading,
    isPocketBaseLive,
    refresh,
  };
}
