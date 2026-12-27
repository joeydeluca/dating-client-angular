import {Component, OnInit} from '@angular/core';
import {RecipientProfileService} from '../services/recipient-profile.service';
import {Message} from '../models/Message';
import {MatSnackBar} from '@angular/material/snack-bar';
import {AuthService} from '../services/auth.service';
import {Router, ActivatedRoute, Params} from '@angular/router';
import {SharedService} from '../services/shared.service';
import {BlockService} from '../services/block.service';
import {AnalyticsService} from '../services/analytics.service';
import {Observable} from 'rxjs';
import {PAYWALL_V2_ENABLED, parsePaywallError, PaywallError} from '../common/paywall';



@Component({
  selector: 'view-conversation',
  templateUrl: './view-conversation.component.html',
  styleUrls: ['./view-conversation.component.css']
})
export class ViewConversationComponent implements OnInit {
    messages: Message[];
    recipientUsername: string;
    recipientProfileId: number;
    userId: number;
    newMessageText: string;
    isSending: boolean;
    isUnreadMessages: boolean;
    showBlockConfirm = false;
    paywall: PaywallError;
    blockSubmitting = false;
    blockError: string;

    constructor(
        private route: ActivatedRoute,
        private recipientProfileService: RecipientProfileService,
        private authService: AuthService,
        private blockService: BlockService,
        private analytics: AnalyticsService,
        private router: Router,
        private snackBar: MatSnackBar) {
    }

    ngOnInit() {
        this.route.params.subscribe((params: Params) => {
            this.recipientProfileId = +params['recipientUserId'];
                this.loadMessages(this.recipientProfileService.getMessages());
        });
    }

    loadMessages(messages: Observable<Message[]>): void {
        SharedService.showLoader.next(true);
         messages.subscribe(
                    (result) => {
                        const messagesToDisplay: Message[] = [];

                        if (!result) {
                            this.handleError('Something went wrong :(');
                            return;
                        }

                        result.forEach((message: Message) => {
                            if (message.fromUser.id === this.recipientProfileId || message.toUser.id === this.recipientProfileId) {
                                messagesToDisplay.push(message);
                                if (!message.readDate && message.fromUser.id === this.recipientProfileId) {
                                    this.isUnreadMessages = true;
                                }
                            }
                        });

                        if (!messagesToDisplay) {
                            this.handleError('Something went wrong :(');
                            return;
                        }

                        if (messagesToDisplay[0].fromUser.id === this.authService.getAuthContext().userId) {
                            this.recipientUsername = messagesToDisplay[0].toUser.username;
                        } else {
                            this.recipientUsername = messagesToDisplay[0].fromUser.username;
                        }

                        this.userId = this.authService.getAuthContext().userId;

                        messagesToDisplay.sort((a, b) => {
                            if (a.id < b.id) { return 1; } else if (a.id > b.id) { return -1; } else { return 0; }
                        });

                        this.messages = messagesToDisplay;

                        if (this.isUnreadMessages) {
                            this.recipientProfileService.markMessagesAsRead(this.recipientProfileId).subscribe();
                        }
                        SharedService.showLoader.next(false);
                    },
                    (error) => {
                        SharedService.showLoader.next(false);
                        if (!this.maybeShowPaywall(error)) {
                            this.handleError('Failed to retrieve messages');
                        }
                    }
                );
    }

    sendMessage(): void {
        if (!this.newMessageText) {
            return;
        }
        this.analytics.firstAction('message');

        this.isSending = true;
        SharedService.showLoader.next(true);
        this.recipientProfileService.sendMessage(this.recipientProfileId, this.newMessageText)
        .subscribe(() => {
            SharedService.showLoader.next(false);
            this.handleSuccess('Message sent');
            this.isSending = false;
            this.newMessageText = '';
            this.loadMessages(this.recipientProfileService.getMessages());
        },
        (error) => {
            SharedService.showLoader.next(false);
            this.isSending = false;
            if (!this.maybeShowPaywall(error)) {
                console.error(error);
                this.handleError('Failed to send message');
            }
        });
    }

    /**
     * Phase 2: structured paywall error -> contextual modal
     * ("Continue your conversation with X"). Returns false when the flag
     * is off or the error is not a paywall, so callers keep the
     * historical error handling and live behaviour is unchanged.
     */
    private maybeShowPaywall(error: any): boolean {
        if (!PAYWALL_V2_ENABLED) {
            return false;
        }
        const paywall = parsePaywallError(error, 'message_limit');
        if (!paywall) {
            return false;
        }
        if (!paywall.recipientUsername) {
            paywall.recipientUsername = this.recipientUsername;
        }
        this.paywall = paywall;
        return true;
    }

    closePaywall(): void {
        this.paywall = null;
    }

    openBlockConfirm(): void {
        this.blockError = null;
        this.showBlockConfirm = true;
    }

    closeBlockConfirm(): void {
        if (!this.blockSubmitting) {
            this.showBlockConfirm = false;
            this.blockError = null;
        }
    }

    submitBlock(): void {
        this.blockSubmitting = true;
        this.blockError = null;
        this.blockService.blockUser(this.recipientProfileId).subscribe(
            () => {
                this.blockSubmitting = false;
                this.showBlockConfirm = false;
                this.handleSuccess((this.recipientUsername || 'Member')
                    + ' has been blocked. You can unblock them anytime in Settings.');
                this.router.navigate(['/messages']);
            },
            (error) => {
                this.blockSubmitting = false;
                console.error(error);
                this.blockError = 'Could not block this member right now. Please try again in a moment.';
            }
        );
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
