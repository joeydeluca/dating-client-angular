import {Component, EventEmitter, Input, OnChanges, Output, SimpleChanges} from '@angular/core';
import {Router} from '@angular/router';
import {AnalyticsService} from '../../services/analytics.service';
import {PaywallTrigger} from '../../common/paywall';

/**
 * Phase 2 contextual paywall modal. Shown when a free user hits the
 * continued-messaging limit (structured API paywall error). Honest copy
 * only: no countdowns, no fake scarcity, no pre-checked anything.
 * The CTA routes to /upgrade carrying the trigger (and who the
 * conversation is with) so that page can stay contextual and checkout
 * analytics can attribute by trigger.
 */
@Component({
    selector: 'paywall-modal',
    template: `
    <div class="paywall-backdrop" *ngIf="visible" (click)="close()">
      <div class="paywall-card" role="dialog" aria-modal="true" aria-labelledby="paywall-title"
           (click)="$event.stopPropagation()">
        <button type="button" class="paywall-close" aria-label="Close" (click)="close()">&times;</button>
        <h3 id="paywall-title">{{title}}</h3>
        <p>{{body}}</p>
        <ul class="paywall-features">
          <li>Keep messaging without the free limit</li>
          <li>Read every message you receive</li>
          <li>See who's viewed your profile</li>
          <li>Rank higher in search results</li>
        </ul>
        <button type="button" class="btn btn-paywall btn-block" (click)="seePlans()">See plans</button>
        <button type="button" class="btn btn-link btn-block paywall-later" (click)="close()">Not now</button>
        <p class="paywall-terms">Paid membership renews automatically until you cancel.
           Cancel anytime from your PayPal account — no need to contact us — and
           keep access until the end of your paid period.
           Prices in USD; you'll see the exact total before you pay.</p>
      </div>
    </div>
    `,
    styles: [`
    .paywall-backdrop {
        position: fixed; inset: 0; background: rgba(0, 0, 0, 0.55);
        z-index: 1060; display: flex; align-items: center; justify-content: center;
        padding: 1rem;
    }
    .paywall-card {
        background: #fff; border-radius: 12px; padding: 1.5rem;
        width: 100%; max-width: 440px; max-height: 92vh; overflow-y: auto;
        position: relative; text-align: left;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
    }
    .paywall-card h3 { font-weight: 800; margin-bottom: 0.75rem; padding-right: 2rem; }
    .paywall-close {
        position: absolute; top: 0.5rem; right: 0.75rem; border: 0; background: none;
        font-size: 1.6rem; line-height: 1; color: #555; cursor: pointer; padding: 0.25rem;
    }
    .paywall-features { list-style: none; padding: 0; margin: 1rem 0 1.25rem; }
    .paywall-features li { padding: 0.3rem 0 0.3rem 1.6rem; position: relative; }
    .paywall-features li::before {
        content: "\\2713"; position: absolute; left: 0; color: #c3105b; font-weight: 800;
    }
    .btn-paywall {
        background: #c3105b; color: #fff; font-weight: 700; min-height: 52px;
        border-radius: 8px; font-size: 1.05rem;
    }
    .btn-paywall:hover, .btn-paywall:focus { background: #a50d4d; color: #fff; }
    .paywall-later { color: #555; min-height: 48px; }
    .paywall-terms { color: #444; font-size: 0.82rem; margin: 0.75rem 0 0; }
    `]
})
export class PaywallModalComponent implements OnChanges {
    @Input() visible = false;
    @Input() trigger: PaywallTrigger = 'message_limit';
    @Input() recipientUsername: string;
    /** Server-provided explanation, when the API sends one. */
    @Input() message: string;
    @Input() titleOverride: string;
    @Output() closed = new EventEmitter<void>();

    constructor(private router: Router, private analytics: AnalyticsService) {
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['visible'] && this.visible) {
            this.analytics.paywallViewed(this.trigger); this.analytics.setAttribution(this.trigger);
        }
    }

    get title(): string {
        if (this.titleOverride) return this.titleOverride;
        return this.recipientUsername
            ? 'Continue your conversation with ' + this.recipientUsername
            : 'Continue the conversation';
    }

    get body(): string {
        if (this.message) {
            return this.message;
        }
        return 'You\'ve reached the free messaging limit. '
            + 'Upgrade to keep the conversation going — your draft is saved right where you left it.';
    }

    seePlans(): void {
        const queryParams: any = {trigger: this.trigger};
        if (this.recipientUsername) {
            queryParams['with'] = this.recipientUsername;
        }
        this.closed.emit();
        this.router.navigate(['/upgrade'], {queryParams});
    }

    close(): void {
        this.closed.emit();
    }
}
