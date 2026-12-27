import {Profile} from './Profile';

export class User {
  id: number;
  gender: string;
  genderSeeking: string;
  email: string;
  username: string;
  profile: Profile;
  birthDate: string;
  isPaid: boolean;
  createdDate: string;
  completionStatus: number;
  emailVerified: boolean;
  hasProfilePhoto: boolean;
  emailSubscription: EmailSubscription = new EmailSubscription();
  /** Registration-only opt-in flag sent in the create payload. */
  marketingOptIn?: boolean;
  /** Absent on older API responses; treat missing as not opted in. */
  marketingConsentStatus?: 'none' | 'opted_in' | 'opted_out' | 'suppressed';
}

export class EmailSubscription {
  // Default subscribed, matching the API getter for unset columns.
  isSubscribedNewMailAlert = true;
  isSubscribedNewFlirtAlert = true;
  isSubscribedFavoritedMeAlert = true;
}
