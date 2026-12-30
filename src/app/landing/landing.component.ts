import {Component, OnInit, OnDestroy, Input} from '@angular/core';
import {FormBuilder, Validators, FormGroup} from '@angular/forms';
import {User} from '../models/User';
import {ValidationService} from '../services/validation.service';
import {UserService} from '../services/user.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Router} from '@angular/router';
import {SharedService} from '../services/shared.service';
import {AnalyticsService} from '../services/analytics.service';
import {PAYWALL_V2_ENABLED, PROPOSED_PLANS, formatMoney} from '../common/paywall';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../environments/environment';
import {Title, Meta} from '@angular/platform-browser';
import {DATING_SUNDAY_PROMO_HREF, isDatingSundayPromoVisible} from '../common/dating-sunday-promo';

@Component({
  selector: 'landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.css']
})
export class LandingComponent implements OnInit, OnDestroy {
  user = new User();
  joinForm: any;
  submitting: boolean;
  showOptInPrompt = false;
  private optInViaPopup = false;
  // AI-generated sample profiles (not real members). Three are picked at
  // random on each page load to show the kind of profile seen inside.
  sampleProfiles = [
    {name: 'Megan', age: 38, city: 'Columbus', photo: 'assets/img/sample-profiles/sample-1.jpg', tag: 'Great cook. Questionable dancer.', blurb: 'Looking for someone who laughs at bad puns and means it.'},
    {name: 'Sam', age: 44, city: 'Denver', photo: 'assets/img/sample-profiles/sample-2.jpg', tag: 'Bald, bold, and house-trained.', blurb: 'Two truths and a lie: ask me which is which.'},
    {name: 'Carol', age: 51, city: 'Portland', photo: 'assets/img/sample-profiles/sample-3.jpg', tag: 'Book club regular, trail walker.', blurb: 'Here for real conversation, not a highlight reel.'},
    {name: 'Arjun', age: 35, city: 'Austin', photo: 'assets/img/sample-profiles/sample-4.jpg', tag: 'Curry enthusiast. Karaoke risk.', blurb: 'Kindness first, everything else negotiable.'},
    {name: 'Dana', age: 42, city: 'Chicago', photo: 'assets/img/sample-profiles/sample-5.jpg', tag: 'Dog person. Plant killer.', blurb: 'Sundays are for markets, music, and naps.'},
    {name: 'Greg', age: 52, city: 'Nashville', photo: 'assets/img/sample-profiles/sample-6.jpg', tag: 'Dad jokes, professionally delivered.', blurb: 'Coffee first. Then we can talk about feelings.'},
    {name: 'Grace', age: 34, city: 'Seattle', photo: 'assets/img/sample-profiles/sample-7.jpg', tag: 'Noodle critic. Hiking novice.', blurb: 'Looking for a partner in low-key adventures.'},
    {name: 'Rosa', age: 47, city: 'Phoenix', photo: 'assets/img/sample-profiles/sample-8.jpg', tag: 'Salsa dancer, spreadsheet whisperer.', blurb: 'Warm heart, sharp wit, zero games.'}
  ];
  visibleSamples = [];
  /** Phase 2 approved pricing; flag off keeps the live $19/$29/$39 tiers. */
  paywallV2 = PAYWALL_V2_ENABLED;
  proposedPlans = PROPOSED_PLANS;
  currentYear = new Date().getFullYear();
  joinError = '';
  joinErrorNeedsHelp = false;
  recentlyActiveMembers: number = null;
  activityWindowDays = 7;
  testimonials: Array<{displayName: string, body: string}> = [];
  /** Homepage Dating Sunday banner; hidden from 2027-01-04 00:00 America/Toronto. */
  showDatingSundayPromo = isDatingSundayPromoVisible();
  datingSundayPromoHref = DATING_SUNDAY_PROMO_HREF;
  private joinStarted = false;
  private pricingObserver: IntersectionObserver;

  constructor(private fb: FormBuilder,
              private userService: UserService,
              private snackBar: MatSnackBar,
              private router: Router,
              private analytics: AnalyticsService,
              private http: HttpClient,
              private title: Title,
              private meta: Meta) {
    this.joinForm = this.fb.group({
      'gender': ['', [Validators.required]],
      'genderSeeking': ['', [Validators.required]],
      'email': ['', [Validators.required, ValidationService.emailValidator]],
      'username': ['', [Validators.required, Validators.maxLength(20)]],
      'password': ['', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]],
      // Optional marketing opt-in: unchecked by default, never required.
      'marketingOptIn': [false]
    });
  }


  ngOnInit() {
    this.analytics.captureAcquisition();
    const pinned = (typeof window !== 'undefined' && (window as any).__LANDING_SAMPLES) || [];
    if (pinned.length) {
      this.visibleSamples = pinned.map((name: string) => this.sampleProfiles.find(sample => sample.name === name)).filter(Boolean);
    }
    if (this.visibleSamples.length !== 3) {
      const pool = this.sampleProfiles.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      this.visibleSamples = pool.slice(0, 3);
    }
    this.title.setTitle('Ugly Schmucks | Ugly Dating Community');
    this.meta.updateTag({name: 'description', content: 'Ugly dating for people who want to be judged on personality, not looks. Join free, search, flirt, and read messages. Paid plans from $8.33/mo.'});
    const homeUrl = 'https://www.uglyschmucks.com/';
    const homeImage = 'https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg';
    this.meta.updateTag({property: 'og:title', content: 'Ugly Schmucks | Ugly Dating Community'});
    this.meta.updateTag({property: 'og:description', content: 'Ugly dating for people who want to be judged on personality, not looks. Join free, search, flirt, and read messages. Paid plans from $8.33/mo.'});
    this.meta.updateTag({property: 'og:url', content: homeUrl});
    this.meta.updateTag({property: 'og:image', content: homeImage});
    this.meta.updateTag({property: 'og:image:width', content: '1200'});
    this.meta.updateTag({property: 'og:image:height', content: '630'});
    this.meta.updateTag({name: 'twitter:card', content: 'summary_large_image'});
    this.meta.updateTag({name: 'twitter:title', content: 'Ugly Schmucks | Ugly Dating Community'});
    this.meta.updateTag({name: 'twitter:description', content: 'Ugly dating for people who want to be judged on personality, not looks. Join free, search, flirt, and read messages. Paid plans from $8.33/mo.'});
    this.meta.updateTag({name: 'twitter:image', content: homeImage});
    let canonical = document.querySelector('link[rel=canonical]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = 'https://www.uglyschmucks.com/';
    this.http.get<any>(environment.apiUrl + '/public/site-activity').subscribe(
      (res) => {
        if (res && typeof res.recentlyActiveMembers === 'number') {
          this.recentlyActiveMembers = res.recentlyActiveMembers;
          this.activityWindowDays = res.windowDays || 7;
        }
      },
      () => { this.recentlyActiveMembers = null; }
    );
    this.http.get<any>(environment.apiUrl + '/public/testimonials').subscribe(
      (res) => { this.testimonials = (res && res.testimonials) ? res.testimonials : []; },
      () => { this.testimonials = []; }
    );
    // Fire pricing_view once when the pricing section scrolls into view.
    const pricing = document.getElementById('pricing');
    if (pricing && typeof IntersectionObserver !== 'undefined') {
      this.pricingObserver = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
          this.analytics.pricingView();
          if (this.paywallV2) {
            this.analytics.paywallViewed('landing_pricing');
          }
          this.pricingObserver.disconnect();
        }
      }, {threshold: 0.25});
      this.pricingObserver.observe(pricing);
    }
  }

  ngOnDestroy() {
    if (this.pricingObserver) {
      this.pricingObserver.disconnect();
    }
  }

  onJoinStart() {
    if (!this.joinStarted) {
      this.joinStarted = true;
      this.analytics.joinStart();
    }
  }

  onDatingSundayPromoClick() {
    this.analytics.ctaClick('dating_sunday_banner');
  }

  scrollToJoin(location: string) {
    this.analytics.ctaClick(location);
    const join = document.getElementById('join');
    if (join) {
      join.scrollIntoView({behavior: 'smooth', block: 'start'});
      const email = document.getElementById('email');
      if (email) {
        // Focus after scroll so mobile keyboards don't fight the animation.
        setTimeout(() => email.focus({preventScroll: true}), 450);
      }
    }
  }

  money(value: number): string {
    return formatMoney(value);
  }

  onPricingCta(plan: string) {
    // Non-members can't check out (PayPal needs an account id), so pricing
    // CTAs route to the free join form; plan is only an analytics label.
    this.analytics.ctaClick('pricing_' + plan);
    this.scrollToJoin('pricing');
  }

  onSubmit() {
    if (this.joinForm.dirty && this.joinForm.valid) {
      // One clear re-ask if marketing box left unchecked; either answer continues signup.
      if (!this.joinForm.value.marketingOptIn && !this.showOptInPrompt) {
        this.showOptInPrompt = true;
        this.analytics.emailOptInPromptViewed();
        return;
      }
      this.doSubmit();
    } else {
      this.markFormGroupTouched(this.joinForm);
    }
  }

  answerOptInPrompt(yes: boolean) {
    this.showOptInPrompt = false;
    if (yes) {
      this.joinForm.patchValue({marketingOptIn: true});
      this.optInViaPopup = true;
      this.analytics.emailOptInAccepted('popup');
    } else {
      this.analytics.emailOptInDeclined();
    }
    this.doSubmit();
  }

  private doSubmit() {
      if (this.joinForm.value.marketingOptIn && !this.optInViaPopup) { this.analytics.emailOptInAccepted('checkbox'); }
      this.submitting = true;
      SharedService.showLoader.next(true);
      this.user = this.joinForm.value;
      this.user.marketingOptIn = !!this.joinForm.value.marketingOptIn;
      this.joinError = '';
      this.joinErrorNeedsHelp = false;
      this.userService.createUser(this.user)
        .subscribe(
        (result) => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.analytics.signUp();
          if (result && (result as any).userId != null) {
            this.analytics.setUserId((result as any).userId);
          }
          this.analytics.postAttribution();
          this.router.navigate(['/join-completion']);
        },
        (error) => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          const message = (typeof error === 'string') ? error : 'Could not create your account. Please try again.';
          this.joinError = message;
          this.joinErrorNeedsHelp = /already associated|already has an account|must be unique|log in or reset/i.test(message);
          this.snackBar.open(message, null, {
            duration: 6000,
            panelClass: ['bg-danger', 'snackbar']
          });
        }
      );
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    (<any>Object).values(formGroup.controls).forEach(control => {
      if (control.controls) { // control is a FormGroup
        this.markFormGroupTouched(control);
      } else { // control is a FormControl
        control.markAsTouched();
      }
    });
  }
}
