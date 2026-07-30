import { differenceInDays } from 'date-fns';

export const calculateDonorScore = (donor, searchCity) => {
  let score = 0;
  
  // City match (highest priority)
  if (donor.city.toLowerCase() === searchCity.toLowerCase()) {
    score += 50;
  }
  
  // Response rate
  score += (donor.responseRate ?? 50) * 0.2;
  
  // Days since last donation (recency, but still eligible)
  const daysSince = donor.lastDonationDate 
    ? differenceInDays(new Date(), new Date(donor.lastDonationDate))
    : 365; // Assume long time if never donated
  
  // Favor those who haven't donated recently but are eligible (90+ days)
  // But also favor those who are active
  if (daysSince > 90) {
    score += Math.min(daysSince / 10, 20); // Max 20 points for being "ready"
  }
  
  // Badge bonus
  score += (donor.badges?.length || 0) * 5; // 5 points per badge
  
  return score;
};

export const rankDonors = (donors, searchCity) => {
  return donors
    .map(donor => ({
      ...donor,
      score: calculateDonorScore(donor, searchCity)
    }))
    .sort((a, b) => b.score - a.score);
};
