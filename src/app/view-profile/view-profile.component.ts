import {Component, OnInit} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {RecipientProfileService} from '../services/recipient-profile.service';
import {UserService} from '../services/user.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Router, ActivatedRoute, Params} from '@angular/router';
import {RecipientProfile} from '../models/RecipientProfile';
import {SharedService} from '../services/shared.service';
import {AuthService} from '../services/auth.service';
import {BlockService} from '../services/block.service';
import {AnalyticsService} from '../services/analytics.service';
import {parseAboutMe, ParsedAboutMe} from '../common/profile-prompts';
import {PAYWALL_V2_ENABLED, parsePaywallError, PaywallError} from '../common/paywall';



@Component({
  selector: 'view-profile',
  templateUrl: './view-profile.component.html',
  styleUrls: ['./view-profile.component.css'],
})
export class ViewProfileComponent implements OnInit {
  recipientProfile: RecipientProfile;

  nullEssayText = 'Contact me to find out';

  newMessageText: string;
  isSendingMessage: boolean;

  isProfileReported: boolean = false;
  isBlocked: boolean = false;

  showBlockConfirm = false;
  paywall: PaywallError;
  showReportDialog = false;
  reportReasons = [
    {value: 'fake_scam', label: 'Fake profile or scam'},
    {value: 'harassment', label: 'Harassment or abusive messages'},
    {value: 'inappropriate_photo', label: 'Inappropriate photo'},
    {value: 'underage', label: 'Appears to be under 18'},
    {value: 'other', label: 'Other'}
  ];
  selectedReportReason = '';
  reportDetails = '';
  dialogError: string;
  dialogSubmitting = false;

  constructor(
    private router: Router ,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private recipientProfileService: RecipientProfileService,
    private blockService: BlockService,
    private analytics: AnalyticsService,
    private authService: AuthService) {
      window.scrollTo(0, 0);
  }

  ngOnInit(): void {
     SharedService.showLoader.next(true);

    this.route.params.subscribe((params: Params) => {
      const recipientProfileId = +params['id'];
      this.recipientProfileService.getRecipientProfile(recipientProfileId)
      .subscribe(
        (result) => {
          this.recipientProfile = result;
           SharedService.showLoader.next(false);
        },
        (error) => {
          console.error(error);
          this.handleError('Error loading profile');
           SharedService.showLoader.next(false);
        });
    });
  }

  getEssayText(input): string {
    return input ? input : this.nullEssayText;
  }

  get parsedAboutMe(): ParsedAboutMe {
    return parseAboutMe(this.recipientProfile && this.recipientProfile.profile
      ? this.recipientProfile.profile.aboutMe : null);
  }

  sendFlirt(recipientUserId: number, recipientUsername: string): void {
    this.analytics.firstAction('flirt');
    SharedService.showLoader.next(true);
    this.recipientProfileService.sendFlirt(recipientUserId)
      .subscribe(() => {
        SharedService.showLoader.next(false);
        this.handleSuccess(`You sent a flirt to ${recipientUsername}`);
      },
      (error) => {
        SharedService.showLoader.next(false);
        console.error(error);
        this.handleError('Error sending flirt');
      });
  }

  addFavorite(recipientUserId: number, recipientUsername: string): void {
    this.analytics.firstAction('favorite');
    SharedService.showLoader.next(true);
    this.recipientProfileService.addFavorite(recipientUserId)
      .subscribe(() => {
        SharedService.showLoader.next(false);
        this.handleSuccess(`You favorited ${recipientUsername}`);
      },
      (error) => {
        SharedService.showLoader.next(false);
         this.handleError(error);
      });
  }

  openReportDialog(): void {
    if (this.isProfileReported) {
      this.handleSuccess('You have already reported this profile');
      return;
    }
    this.dialogError = null;
    this.selectedReportReason = '';
    this.reportDetails = '';
    this.showReportDialog = true;
  }

  closePaywall(): void {
    this.paywall = null;
  }

  closeDialogs(): void {
    if (!this.dialogSubmitting) {
      this.showReportDialog = false;
      this.showBlockConfirm = false;
      this.dialogError = null;
    }
  }

  submitReport(): void {
    if (!this.selectedReportReason) {
      this.dialogError = 'Please pick a reason so we can review this properly.';
      return;
    }
    this.dialogSubmitting = true;
    this.dialogError = null;
    this.recipientProfileService.reportProfile(
        this.recipientProfile.userId, this.selectedReportReason, this.reportDetails)
      .subscribe(() => {
        this.dialogSubmitting = false;
        this.showReportDialog = false;
        this.isProfileReported = true;
        this.handleSuccess('Profile has been reported and will be reviewed. Thank you.');
      },
      (error) => {
        this.dialogSubmitting = false;
        console.error(error);
        this.dialogError = 'Could not send your report right now. Please try again in a moment.';
      });
  }

  openBlockConfirm(): void {
    this.dialogError = null;
    this.showBlockConfirm = true;
  }

  submitBlock(): void {
    this.dialogSubmitting = true;
    this.dialogError = null;
    this.blockService.blockUser(this.recipientProfile.userId)
      .subscribe(() => {
        this.dialogSubmitting = false;
        this.showBlockConfirm = false;
        this.isBlocked = true;
        this.handleSuccess(this.recipientProfile.username + ' has been blocked. You can unblock them anytime in Settings.');
        this.router.navigate(['/search']);
      },
      (error) => {
        this.dialogSubmitting = false;
        console.error(error);
        this.dialogError = 'Could not block this member right now. Please try again in a moment.';
      });
  }

  sendMessage(): void {
    if (!this.newMessageText) {
      return;
    }
    this.analytics.firstAction('message');

    if (!PAYWALL_V2_ENABLED && !this.authService.getAuthContext().paid) {
      this.snackBar.open('This feature requires an upgraded membership', null, {
        duration: 4000,
        panelClass: ['bg-warning', 'snackbar']
      });
      this.router.navigate(['/upgrade']);
      return;
    }

    this.isSendingMessage = true;
    SharedService.showLoader.next(true);
    this.recipientProfileService.sendMessage(this.recipientProfile.userId, this.newMessageText)
    .subscribe(() => {
        SharedService.showLoader.next(false);
        this.handleSuccess('Message sent');
        this.isSendingMessage = false;
        this.newMessageText = '';
        this.recipientProfileService.getMessages().subscribe();
    },
    (error) => {
        SharedService.showLoader.next(false);
        this.isSendingMessage = false;
        const paywall = PAYWALL_V2_ENABLED ? parsePaywallError(error, 'message_send') : null;
        if (paywall) {
            if (!paywall.recipientUsername && this.recipientProfile) {
                paywall.recipientUsername = this.recipientProfile.username;
            }
            this.paywall = paywall;
        } else {
            console.error(error);
            this.handleError('Failed to send message');
        }
    });
    }

    private handleError(message: string): void {
      this.snackBar.open(message, null, {
          duration: 4000,
          panelClass: ['bg-danger', 'snackbar']
      });
    }

    private handleSuccess(message: string): void {
      this.snackBar.open(message, null, {
          duration: 4000,
          panelClass: ['bg-success', 'snackbar']
      });
    }

}
