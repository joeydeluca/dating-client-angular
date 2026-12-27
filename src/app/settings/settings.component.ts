import {Component, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {AuthService} from '../services/auth.service';
import {UserService} from '../services/user.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {SharedService} from '../services/shared.service';
import {Subscription} from '../models/Subscription';
import {PaymentService} from '../services/payment.service';
import {PaymentPageData} from '../models/PaymentPageData';
import {User, EmailSubscription} from '../models/User';
import {BlockService} from '../services/block.service';
import {BlockedUser} from '../models/Block';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import {environment} from '../../environments/environment';


@Component({
  selector: 'settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
    accountStatus: string;
    subscription: Subscription;
    paymentPageData: PaymentPageData;
    isSubscriptionExpired: boolean;
    user: User = new User();
    blockedUsers: BlockedUser[] = [];
    blockedLoading = true;
    blockedError: string;
    unblockingId: number;
    savingNotifications = false;
    marketingOptedIn = false;
    savingMarketing = false;
    testimonialName = '';
    testimonialBody = '';
    testimonialConsent = false;
    testimonialSubmitting = false;
    testimonialMessage = '';

    constructor(
        private authService: AuthService,
        private userService: UserService,
        private paymentService: PaymentService,
        private blockService: BlockService,
        private snackBar: MatSnackBar,
        private router: Router,
        private http: HttpClient) {
    }

    ngOnInit() {
        SharedService.showLoader.next(true);
        this.accountStatus = this.authService.getAuthContext().paid ? 'UPGRADED' : 'BASIC';

        this.userService.getUser().subscribe(
            (user) => {
                this.user = user;
                this.normalizeEmailSubscription();
                // Missing field (older API/cache) = off.
                this.marketingOptedIn = !!user && user.marketingConsentStatus === 'opted_in';
            },
            (error) => {
                this.showError(error);
            },
            () => SharedService.showLoader.next(false)
        );

        this.userService.getSubscription().subscribe(
            (subscription) => {
                this.subscription = subscription;
                this.isSubscriptionExpired = new Date(subscription.endDate) < new Date();
            },
            (error) => {},
            () => SharedService.showLoader.next(false)
        );

        this.loadBlockedUsers();

        this.paymentService.getPaymentPageData()
        .subscribe(
            (result) => this.paymentPageData = result
        );
    }

    loadBlockedUsers(): void {
        this.blockedLoading = true;
        this.blockedError = null;
        this.blockService.getBlockedUsers().subscribe(
            (blocked) => {
                this.blockedUsers = blocked;
                this.blockedLoading = false;
            },
            (error) => {
                // Older API without block endpoints: degrade gracefully.
                console.error(error);
                this.blockedUsers = [];
                this.blockedLoading = false;
                this.blockedError = 'Blocked members could not be loaded right now.';
            }
        );
    }

    unblock(blocked: BlockedUser): void {
        this.unblockingId = blocked.userId;
        this.blockService.unblockUser(blocked.userId).subscribe(
            () => {
                this.unblockingId = null;
                this.blockedUsers = this.blockedUsers.filter(b => b.userId !== blocked.userId);
                this.showSuccess(blocked.username + ' has been unblocked.');
            },
            (error) => {
                this.unblockingId = null;
                console.error(error);
                this.showError('Could not unblock ' + blocked.username + ' right now. Please try again.');
            }
        );
    }

    logout(): void {
        this.authService.logout();
        this.userService.clearCache();
        this.snackBar.open('You have logged out', null, { duration: 4000, panelClass: ['bg-success', 'snackbar'] });
        this.router.navigate(['/login']);
    }

    /**
     * Cached/legacy user objects may lack emailSubscription (or individual
     * fields); the toggles must still render and bind. Missing = default
     * subscribed, matching the API getter.
     */
    private normalizeEmailSubscription(): void {
        if (!this.user) {
            this.user = new User();
        }
        const sub: EmailSubscription = this.user.emailSubscription || new EmailSubscription();
        if (sub.isSubscribedNewMailAlert === undefined || sub.isSubscribedNewMailAlert === null) {
            sub.isSubscribedNewMailAlert = true;
        }
        if (sub.isSubscribedNewFlirtAlert === undefined || sub.isSubscribedNewFlirtAlert === null) {
            sub.isSubscribedNewFlirtAlert = true;
        }
        if (sub.isSubscribedFavoritedMeAlert === undefined || sub.isSubscribedFavoritedMeAlert === null) {
            sub.isSubscribedFavoritedMeAlert = true;
        }
        this.user.emailSubscription = sub;
    }

    /** Slide toggle flipped: save immediately, revert the switch on failure. */
    onToggle(field: string, value: boolean): void {
        this.normalizeEmailSubscription();
        this.user.emailSubscription[field] = value;
        this.savingNotifications = true;
        this.userService.updateEmailSubscription(this.user.emailSubscription).subscribe(
            (user) => {
                this.savingNotifications = false;
                if (user && user.emailSubscription) {
                    this.user.emailSubscription = user.emailSubscription;
                    this.normalizeEmailSubscription();
                }
                this.showSuccess('Email notifications saved');
            },
            () => {
                this.savingNotifications = false;
                this.user.emailSubscription[field] = !value;
                this.showError('Could not save. Please try again.');
            }
        );
    }

    /** Marketing consent toggle: separate from the alert toggles above. */
    onToggleMarketing(value: boolean): void {
        this.marketingOptedIn = value;
        this.savingMarketing = true;
        this.userService.updateMarketingConsent(value).subscribe(
            (body) => {
                this.savingMarketing = false;
                const status = (body && body.marketingConsentStatus) ||
                    (value ? 'opted_in' : 'opted_out');
                if (this.user) {
                    this.user.marketingConsentStatus = status;
                }
                this.marketingOptedIn = status === 'opted_in';
                this.showSuccess('Email preferences saved');
            },
            () => {
                this.savingMarketing = false;
                this.marketingOptedIn = !value;
                this.showError('Could not save. Please try again.');
            }
        );
    }

    onSubmit(): void {
        this.normalizeEmailSubscription();
        this.savingNotifications = true;
        this.userService.updateEmailSubscription(this.user.emailSubscription).subscribe(
            () => {this.showSuccess('Done'); this.savingNotifications = false; },
            () => {this.showError('Request failed'); this.savingNotifications = false; }
        );
    }

    deleteAccount(): void {
        SharedService.showLoader.next(true);
        this.userService.deleteAccount().subscribe(
            () => {
                let message = 'Your account has been deleted. We are sorry to see you go. ';
                if (this.subscription && !this.isSubscriptionExpired) {
                    message += 'If you have a PayPal subscription, please cancel through PayPal.com.';
                }
                this.showSuccess(message);
                SharedService.showLoader.next(false);
                this.authService.logout();
                this.router.navigate(['/']);
            },
            () => {this.showError('Request failed'); SharedService.showLoader.next(false); }
        );
    }

    submitTestimonial(): void {
        if (!this.testimonialConsent) {
            this.testimonialMessage = 'Please confirm consent before submitting.';
            return;
        }
        this.testimonialSubmitting = true;
        this.testimonialMessage = '';
        const auth = this.authService.getAuthContextFromLocal();
        const headers = new HttpHeaders({
            'Content-Type': 'application/json',
            'authorization': auth ? auth.token : ''
        });
        this.http.post(environment.apiUrl + '/testimonials', {
            displayName: this.testimonialName,
            body: this.testimonialBody,
            consent: true
        }, {headers}).subscribe(
            () => {
                this.testimonialSubmitting = false;
                this.testimonialMessage = 'Thanks. Your note is waiting for owner review and is not public yet.';
            },
            () => {
                this.testimonialSubmitting = false;
                this.testimonialMessage = 'Could not submit that note right now.';
            }
        );
    }

    private showError(message: string) {
        this.snackBar.open(message, null, {
            duration: 4000,
            panelClass: ['bg-danger', 'snackbar']
        });
    }

    private showSuccess(message: string) {
        this.snackBar.open(message, null, {
            duration: 4000,
            panelClass: ['bg-success', 'snackbar']
        });
    }

}
