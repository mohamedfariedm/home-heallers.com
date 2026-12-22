export interface ReferralPermissions {
  /** Read-only access to the referral pages. */
  view: boolean;
  settings: boolean;
  influencers: boolean;
  review: boolean;
  payouts: boolean;
  /** Pages A and B can be opened with either view or their own save permission. */
  viewSettings: boolean;
  viewInfluencers: boolean;
  viewFlags: boolean;
}

export const REFERRAL_MENU_PERMISSIONS =
  'referrals.view,referrals.settings,referrals.influencers,referrals.review,referrals.payouts';

export function resolveReferralPermissions(userPermissions: string[] = []): ReferralPermissions {
  const has = (key: string) => userPermissions.includes(key);
  const view = has('referrals.view');
  const settings = has('referrals.settings');
  const influencers = has('referrals.influencers');
  const review = has('referrals.review');
  const payouts = has('referrals.payouts');

  return {
    view,
    settings,
    influencers,
    review,
    payouts,
    viewSettings: view || settings,
    viewInfluencers: view || influencers,
    viewFlags: view || review,
  };
}
