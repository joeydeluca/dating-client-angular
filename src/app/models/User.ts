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
}

export class EmailSubscription {
  // Default subscribed, matching the API getter for unset columns.
  isSubscribedNewMailAlert = true;
  isSubscribedNewFlirtAlert = true;
  isSubscribedFavoritedMeAlert = true;
}
