import {Component, OnInit, OnDestroy, Input} from '@angular/core';
import {FormBuilder, Validators, FormGroup} from '@angular/forms';
import {User} from '../models/User';
import {ValidationService} from '../services/validation.service';
import {UserService} from '../services/user.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Router} from '@angular/router';
import {SharedService} from '../services/shared.service';
import {AnalyticsService} from '../services/analytics.service';

@Component({
  selector: 'landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.css']
})
export class LandingComponent implements OnInit, OnDestroy {
  user = new User();
  joinForm: any;
  submitting: boolean;
  private joinStarted = false;
  private pricingObserver: IntersectionObserver;

  constructor(private fb: FormBuilder,
              private userService: UserService,
              private snackBar: MatSnackBar,
              private router: Router,
              private analytics: AnalyticsService) {
    this.joinForm = this.fb.group({
      'gender': ['', [Validators.required]],
      'genderSeeking': ['', [Validators.required]],
      'email': ['', [Validators.required, ValidationService.emailValidator]],
      'username': ['', [Validators.required, Validators.maxLength(20)]],
      'password': ['', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]]
    });
  }


  ngOnInit() {
    // Fire pricing_view once when the pricing section scrolls into view.
    const pricing = document.getElementById('pricing');
    if (pricing && typeof IntersectionObserver !== 'undefined') {
      this.pricingObserver = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
          this.analytics.pricingView();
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

  onPricingCta(plan: string) {
    // Non-members can't check out (PayPal needs an account id), so pricing
    // CTAs route to the free join form; plan is only an analytics label.
    this.analytics.ctaClick('pricing_' + plan);
    this.scrollToJoin('pricing');
  }

  onSubmit() {
    if (this.joinForm.dirty && this.joinForm.valid) {
      this.submitting = true;
      SharedService.showLoader.next(true);
      this.user = this.joinForm.value;
      this.userService.createUser(this.user)
        .subscribe(
        (result) => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.analytics.signUp();
          this.router.navigate(['/join-completion']);
        },
        (error) => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.snackBar.open(error, null, {
            duration: 4000,
            panelClass: ['bg-danger', 'snackbar']
          });
        }
      );
    } else {
      this.markFormGroupTouched(this.joinForm);
    }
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
