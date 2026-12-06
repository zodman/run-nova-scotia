import { useRnsData } from '../context/RnsDataContext';

export function useMembership() {
  const { membershipPlans, membershipBenefits, siteSettings, loading, isPocketBaseLive, refresh } = useRnsData();
  return {
    plans: membershipPlans,
    benefits: membershipBenefits,
    feesNotice: siteSettings.registrationFeesNotice,
    racerosterUrl: siteSettings.racerosterMembershipUrl,
    loading,
    isPocketBaseLive,
    refresh,
  };
}
