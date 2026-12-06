import { useRnsData } from '../context/RnsDataContext';

export function useSiteSettings() {
  const { siteSettings, loading, isPocketBaseLive, refresh } = useRnsData();
  return { siteSettings, loading, isPocketBaseLive, refresh };
}
