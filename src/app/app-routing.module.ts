import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import {LandingComponent} from './landing/landing.component';
import {JoinCompletionComponent} from './join-completion/join-completion.component';
import {JoinUploadPhotoComponent} from './join-upload-photo/join-upload-photo.component';
import {SearchComponent} from './search/search.component';
import {LoginComponent} from './login/login.component';
import {ForgotPasswordComponent} from './password-reset/forgot-password.component';
import {PasswordResetComponent} from './password-reset/password-reset.component';
import {ViewProfileComponent} from './view-profile/view-profile.component';
import {UpdateProfileComponent} from './update-profile/update-profile.component';
import {MessagesComponent} from './messages/messages.component';
import {ViewConversationComponent} from './messages/view-conversation.component';
import {FavoritesComponent} from './favorites/favorites.component';
import {FlirtsComponent} from './flirts/flirts.component';
import {ProfileViewsComponent} from './profile-views/profile-views.component';
import {UpgradeComponent} from './upgrade/upgrade.component';
import {VerifyPaymentComponent} from './upgrade/verify-payment.component';
import {SettingsComponent} from './settings/settings.component';
import {SupportComponent} from './support/support.component';
import {AiProfileComponent} from './ai-profile/ai-profile.component';
import {SchmuckProfileFixComponent} from './schmuck-profile-fix/schmuck-profile-fix.component';
import {PhotoRoastComponent} from './photo-roast/photo-roast.component';
import {PoorSchmucksComponent} from './poor-schmucks/poor-schmucks.component';
import {DatingPersonalityComponent} from './dating-personality/dating-personality.component';
import {DatingSundayComponent} from './dating-sunday/dating-sunday.component';
import {NotFoundComponent} from './not-found/not-found.component';
import {AdminModerationComponent} from './admin-moderation/admin-moderation.component';

import {AuthGuard} from './guards/auth.guard';
import {PaidGuard} from './guards/paid.guard';
import {NonMemberGuard} from './guards/nonmember.guard';
import {DiscourseSSOGuard} from './guards/discourse-sso-redirect.guard';
import { DocComponent } from './doc/doc.component';

import {TestChatComponent} from './testchat/search.component';



// Direct hosting: poorschmucks.com serves the Poor Schmucks planner at its
// root (same CloudFront/S3 SPA, alternate domain name). Hostname is known at
// module load, before the router initialises.
export const IS_POOR_HOST = typeof window !== 'undefined' && /(^|\.)poorschmucks\.com$/.test(window.location.hostname);
const poorHostRoutes: Routes = IS_POOR_HOST ? [
  { path: '', component: PoorSchmucksComponent },
  { path: 'under-20', component: PoorSchmucksComponent, data: {slug: 'under-20'} },
  { path: 'first-date-on-a-budget', component: PoorSchmucksComponent, data: {slug: 'first-date-on-a-budget'} },
  { path: 'dating-when-broke', component: PoorSchmucksComponent, data: {slug: 'dating-when-broke'} },
  { path: 'free-date-ideas', component: PoorSchmucksComponent, data: {slug: 'free-date-ideas'} },
] : [];

const routes: Routes = [
  ...poorHostRoutes,
  { path: '', component: LandingComponent, canActivate: [NonMemberGuard]},
  { path: 'login', component: LoginComponent, canActivate: [DiscourseSSOGuard, NonMemberGuard]},
  { path: 'doc', component: DocComponent},
  { path: 'forgot-password', component: ForgotPasswordComponent, canActivate: [NonMemberGuard]},
  { path: 'password-reset', component: PasswordResetComponent, canActivate: [NonMemberGuard]},
  { path: 'support', component: SupportComponent},
  { path: 'join-completion', component: JoinCompletionComponent, canActivate: [AuthGuard]},
  { path: 'join-upload-photo', component: JoinUploadPhotoComponent, canActivate: [AuthGuard]},
  { path: 'search', component: SearchComponent, canActivate: [AuthGuard]},
  { path: 'view-profile/:id', component: ViewProfileComponent, canActivate: [AuthGuard]},
  { path: 'update-profile', component: UpdateProfileComponent, canActivate: [AuthGuard]},
  { path: 'messages', component: MessagesComponent, canActivate: [AuthGuard]},
  { path: 'messages/:recipientUserId', component: ViewConversationComponent, canActivate: [AuthGuard, PaidGuard]},
  { path: 'favorites', component: FavoritesComponent, canActivate: [AuthGuard]},
  { path: 'flirts', component: FlirtsComponent, canActivate: [AuthGuard]},
  { path: 'profile-views', component: ProfileViewsComponent, canActivate: [AuthGuard, PaidGuard]},
  { path: 'upgrade', component: UpgradeComponent, canActivate: [AuthGuard]},
  { path: 'verify-payment', component: VerifyPaymentComponent, canActivate: [AuthGuard]},
  { path: 'ai-profile', component: AiProfileComponent, canActivate: [AuthGuard]},
  { path: 'profile-fix', component: SchmuckProfileFixComponent},
  { path: 'profile-fix/:slug', component: SchmuckProfileFixComponent},
  { path: 'photo-roast', component: PhotoRoastComponent},
  { path: 'poor-schmucks', component: PoorSchmucksComponent},
  { path: 'poor-schmucks/:slug', component: PoorSchmucksComponent},
  { path: 'dating-personality', component: DatingPersonalityComponent},
  { path: 'dating-personality/:slug', component: DatingPersonalityComponent},
  { path: 'dating-sunday', component: DatingSundayComponent},
  { path: 'settings', component: SettingsComponent, canActivate: [AuthGuard]},

  { path: 'testchat', component: TestChatComponent, canActivate: [AuthGuard]},
  { path: 'admin/moderation', component: AdminModerationComponent},
  { path: '404', component: NotFoundComponent},
  { path: '**', component: NotFoundComponent},

];

const appRoutingProviders: any[] = [];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  providers: [appRoutingProviders],
  exports: [RouterModule]
})
export class AppRoutingModule { }
