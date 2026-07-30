import { differenceInDays, addDays } from 'date-fns';

export const DONATION_INTERVAL_DAYS = 90;

export const checkEligibility = (lastDonationDate) => {
  if (!lastDonationDate) return { eligible: true, daysLeft: 0 };
  
  const lastDate = new Date(lastDonationDate);
  const today = new Date();
  const daysSince = differenceInDays(today, lastDate);
  
  const eligible = daysSince >= DONATION_INTERVAL_DAYS;
  const daysLeft = eligible ? 0 : DONATION_INTERVAL_DAYS - daysSince;
  const nextEligibleDate = addDays(lastDate, DONATION_INTERVAL_DAYS);
  
  return {
    eligible,
    daysLeft,
    nextEligibleDate
  };
};
