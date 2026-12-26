import {Component, OnInit, ViewChild} from '@angular/core';
import {FormBuilder, Validators, FormGroup} from '@angular/forms';
import {User} from '../models/User';
import {Profile} from '../models/Profile';
import {ValidationService} from '../services/validation.service';
import {UserService} from '../services/user.service';
import {AuthService} from '../services/auth.service';
import {AnalyticsService} from '../services/analytics.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {LocationService} from '../services/location.service';
import {Country, Region, City} from '../models/Location';
import {PhotoService} from '../services/photo.service';
import {Photo} from '../models/Photo';
import {RecaptchaComponent} from 'ng-recaptcha';
import {Router, ActivatedRoute} from '@angular/router';
import {SharedService} from '../services/shared.service';
import {COMPLETION_COMPLETE} from '../guards/auth.guard';
import {PromptAnswersComponent} from '../components/prompt-answers/prompt-answers.component';
import { Plugins } from '@capacitor/core';
const { Geolocation } = Plugins;

/**
 * 3-step onboarding.
 * Step 1 Basics: birthday (18+), country/region/city, terms, reCAPTCHA.
 *   Submitting calls the existing join-completion PUT with basics only;
 *   the user becomes COMPLETE/searchable at that point.
 * Step 2 Photo: upload (reuses d-photo-upload) or skip.
 * Step 3 Prompts: personality prompts + optional about-me, or skip.
 * Deferred fields (ethnicity/body/smoke/children) are not asked here;
 * they stay editable later in update-profile.
 * Finishing or skipping lands on /search pre-filtered (from=onboarding).
 */
@Component({
  selector: 'join-completion',
  templateUrl: './join-completion.component.html',
  styleUrls: ['./join-completion.component.css']
})
export class JoinCompletionComponent implements OnInit {
  @ViewChild(RecaptchaComponent) reCaptchaRef: RecaptchaComponent;
  @ViewChild('promptAnswers') promptAnswers: PromptAnswersComponent;

  step = 1;
  readonly stepNames = ['basics', 'photo', 'prompts'];
  joinForm: any;
  submitting: boolean;
  countries: Country[];
  regions: Region[];
  cities: City[];
  defaultCountry: Country;
  defaultRegion: Region;
  defaultCity: City;
  captchaResponse: string;
  captchaError: string;
  maxBirthday: string;
  minBirthday: string;
  /** Profile returned by the basics PUT, merged into the prompts update. */
  private completedProfile: Profile;

  constructor(private fb: FormBuilder,
              private userService: UserService,
              private authService: AuthService,
              private analytics: AnalyticsService,
              private locationService: LocationService,
              private photoService: PhotoService,
              private snackBar: MatSnackBar,
              private router: Router,
              private route: ActivatedRoute) {

    const today = new Date();
    const max = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
    const min = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
    this.maxBirthday = max.toISOString().slice(0, 10);
    this.minBirthday = min.toISOString().slice(0, 10);

    this.joinForm = this.fb.group({
      'birthday': ['', [Validators.required, ValidationService.adultBirthdayValidator]],
      'country': ['', [Validators.required]],
      'region': ['', [Validators.required]],
      'city': ['', [Validators.required]],
      'agreeToTerms': [false, [ValidationService.checkboxValidator]]
    });
  }

  ngOnInit(): void {
    // Already-complete users may deep-link back to photo/prompts
    // (e.g. from the legacy join-upload-photo route).
    const authContext = this.authService.getAuthContextFromLocal();
    const requestedStep = this.route.snapshot.queryParams['step'];
    if (authContext && authContext.completionStatus === COMPLETION_COMPLETE && requestedStep) {
      const index = this.stepNames.indexOf(requestedStep);
      if (index > 0) {
        this.step = index + 1;
      }
    }
    this.analytics.joinStep(this.stepNames[this.step - 1]);

    this.setCurrentLocation();
    this.loadCountries();
  }

  async setCurrentLocation() {
    try {
      const coordinates = await Geolocation.getCurrentPosition();
      if (!coordinates) {
        return;
      }
      this.locationService.getCurrentLocation(coordinates.coords.latitude, coordinates.coords.longitude)
        .subscribe(
          (result) => {
            this.defaultCountry = {countryId: result.countryId, countryName: result.countryName};
            this.defaultRegion = {regionId: result.regionId, regionName: result.regionName};
            this.defaultCity = {cityId: result.cityId, cityName: result.cityName};
            if (this.countries) {
              const country = this.countries.find(c => c.countryId === this.defaultCountry.countryId);
              if (country) {
                this.joinForm.patchValue({country: country});
                this.loadRegions(country);
              }
            }
          },
          (error) => console.log(error)
        );
    } catch (e) {
      // Geolocation is a nicety only; never block onboarding on it.
    }
  }

  loadCountries() {
    SharedService.showLoader.next(true);
    this.locationService.getCountries()
      .subscribe(
        (result) => {
          // Pin US/Canada to the top without duplicating them.
          const pinned = ['United States', 'Canada']
            .map(name => result.find(c => c.countryName === name))
            .filter(c => !!c);
          this.countries = pinned.concat(result.filter(c => pinned.indexOf(c) === -1));
          const initial = this.defaultCountry
            ? this.countries.find(c => c.countryId === this.defaultCountry.countryId)
            : this.countries[0];
          if (initial) {
            this.joinForm.patchValue({country: initial});
            this.loadRegions(initial);
          }
          SharedService.showLoader.next(false);
        },
        (error) => {
          SharedService.showLoader.next(false);
          this.snackBar.open('Error fetching Country list', null, {
            duration: 4000,
            panelClass: ['bg-danger', 'snackbar']
          });
        }
      );
  }

  loadRegions(country: Country) {
    if (!country || !country.countryId) {
      return;
    }
    // Clear stale selections from a previous country.
    this.joinForm.patchValue({region: '', city: ''});
    this.cities = null;

    SharedService.showLoader.next(true);
    this.locationService.getRegions(country.countryId)
      .subscribe(
        (result) => {
          this.regions = result;
          if (this.defaultRegion && this.defaultCountry
              && country.countryId === this.defaultCountry.countryId) {
            const region = this.regions.find(r => r.regionId === this.defaultRegion.regionId);
            if (region) {
              this.joinForm.patchValue({region: region});
              this.loadCities(region);
            }
          }
          SharedService.showLoader.next(false);
        },
        (error) => {
          SharedService.showLoader.next(false);
          this.snackBar.open('Error fetching Region list', null, {
            duration: 4000,
            panelClass: ['bg-danger', 'snackbar']
          });
        }
      );
  }

  loadCities(region: Region) {
    if (!region || !region.regionId) {
      return;
    }
    this.joinForm.patchValue({city: ''});

    SharedService.showLoader.next(true);
    this.locationService.getCities(region.regionId)
      .subscribe(
        (result) => {
          this.cities = result;
          if (this.defaultCity && this.defaultRegion
              && region.regionId === this.defaultRegion.regionId) {
            const city = this.cities.find(c => c.cityId === this.defaultCity.cityId);
            if (city) {
              this.joinForm.patchValue({city: city});
            }
          }
          SharedService.showLoader.next(false);
        },
        (error) => {
          SharedService.showLoader.next(false);
          this.snackBar.open('Error fetching City list', null, {
            duration: 4000,
            panelClass: ['bg-danger', 'snackbar']
          });
        }
      );
  }

  captchaSubmitted(captcha: string) {
    this.captchaResponse = captcha;
    if (captcha) {
      this.captchaError = null;
    }
  }

  /** Step 1 submit: basics only -> user becomes COMPLETE. */
  onSubmitBasics() {
    this.captchaError = this.captchaResponse ? null
      : 'Please complete the captcha so we know you are human.';
    if (!this.joinForm.valid || !this.captchaResponse) {
      this.markFormGroupTouched(this.joinForm);
      return;
    }

    this.submitting = true;
    SharedService.showLoader.next(true);
    const user = new User();
    const profile = new Profile();
    profile.country = this.joinForm.value.country;
    profile.region = this.joinForm.value.region;
    profile.city = this.joinForm.value.city;
    // Deferred optional fields: explicitly null, filled in later via
    // update-profile. The API accepts basics-only and sets COMPLETE.
    profile.ethnicity = null;
    profile.bodyType = null;
    profile.smoke = null;
    profile.childrenStatus = null;
    profile.aboutMe = null;
    user.profile = profile;
    user.birthDate = this.joinForm.value.birthday;

    this.userService.completeUserJoin(user, this.captchaResponse)
      .subscribe(
        (result) => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.completedProfile = result && result.profile ? result.profile : profile;
          // Keep the local auth context in sync so the AuthGuard resume
          // redirect does not bounce this now-complete user back here.
          const authContext = this.authService.getAuthContextFromLocal();
          if (authContext) {
            authContext.completionStatus = COMPLETION_COMPLETE;
            this.authService.saveAuthContextToLocal(authContext);
          }
          this.analytics.profileComplete();
          this.goToStep(2);
        },
        (error) => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.captchaResponse = null;
          if (this.reCaptchaRef) {
            this.reCaptchaRef.reset();
          }
          this.snackBar.open(error, null, {
            duration: 6000,
            panelClass: ['bg-danger', 'snackbar']
          });
        }
      );
  }

  /** Step 2: photo uploaded + cropped via d-photo-upload. */
  onPhotoUploadSuccess(photo: Photo): void {
    this.photoService.setProfilePhoto(photo.id).subscribe(
      () => {
        this.analytics.photoUpload();
        this.userService.getUserFromServer().subscribe();
        this.goToStep(3);
      },
      (error) => {
        this.snackBar.open('Photo uploaded, but setting it as your profile photo failed. You can retry from your profile.', null, {
          duration: 6000,
          panelClass: ['bg-warning', 'snackbar']
        });
        this.goToStep(3);
      }
    );
  }

  skipPhoto(): void {
    this.goToStep(3);
  }

  /** Step 3 submit: save prompts/about-me, then show matches. */
  onSubmitPrompts(): void {
    if (!this.promptAnswers || !this.promptAnswers.hasContent()) {
      this.finishToMatches();
      return;
    }
    this.submitting = true;
    SharedService.showLoader.next(true);

    const save = (profile: Profile) => {
      profile.aboutMe = this.promptAnswers.serialize();
      this.userService.updateProfile(profile).subscribe(
        () => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.finishToMatches();
        },
        (error) => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.snackBar.open('Could not save your answers — you can add them later from your profile.', null, {
            duration: 6000,
            panelClass: ['bg-warning', 'snackbar']
          });
          this.finishToMatches();
        }
      );
    };

    // PUT /profile replaces the profile, so merge into the full current
    // profile rather than sending aboutMe alone and wiping other fields.
    if (this.completedProfile) {
      save(this.completedProfile);
    } else {
      this.userService.getUserFromServer().subscribe(
        (user) => save(user.profile || new Profile()),
        () => {
          this.submitting = false;
          SharedService.showLoader.next(false);
          this.finishToMatches();
        }
      );
    }
  }

  skipPrompts(): void {
    this.finishToMatches();
  }

  private goToStep(step: number): void {
    this.step = step;
    this.analytics.joinStep(this.stepNames[step - 1]);
    window.scrollTo(0, 0);
  }

  private finishToMatches(): void {
    this.router.navigate(['/search'], {queryParams: {from: 'onboarding'}});
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    (<any>Object).values(formGroup.controls).forEach(control => {
      if (control.controls) {
        this.markFormGroupTouched(control);
      } else {
        control.markAsTouched();
      }
    });
  }
}
