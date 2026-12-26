import {Component, Input} from '@angular/core';

/**
 * Honest trust badge: shown only when the API reports both a verified
 * email and a profile photo. It makes no ID/selfie verification claim.
 * Accepts the flags either on the DTO itself or nested under `profile`,
 * since the API exposes them on profile DTOs.
 */
@Component({
  selector: 'verification-badge',
  template: `
    <span *ngIf="isVerified" class="verified-badge" title="This member verified their email and has a profile photo">
      <span aria-hidden="true">✓</span> Verified email &amp; photo
    </span>
  `,
  styles: [`
    .verified-badge {
      display: inline-block;
      padding: 0.15rem 0.55rem;
      border-radius: 999px;
      background: #e6f4ea;
      color: #137333;
      border: 1px solid #a8dab5;
      font-size: 0.78rem;
      font-weight: 600;
      white-space: nowrap;
    }
  `]
})
export class VerificationBadgeComponent {
  @Input() source: any;

  get isVerified(): boolean {
    const s = this.source;
    if (!s) {
      return false;
    }
    const emailVerified = s.emailVerified != null ? s.emailVerified
      : (s.profile ? s.profile.emailVerified : null);
    const hasProfilePhoto = s.hasProfilePhoto != null ? s.hasProfilePhoto
      : (s.profile ? s.profile.hasProfilePhoto : null);
    return emailVerified === true && hasProfilePhoto === true;
  }
}
