import {Component} from '@angular/core';
import {UserService} from '../services/user.service';
import {PhotoService} from '../services/photo.service';
import {AnalyticsService} from '../services/analytics.service';
import {SharedService} from '../services/shared.service';
import {Photo} from '../models/Photo';
import {Router} from '@angular/router';

/**
 * Legacy standalone photo step. Onboarding now integrates photo as
 * step 2 of join-completion; this route is kept for old links and
 * forwards to the prompts step (or basics, if not yet complete).
 */
@Component({
  selector: 'join-upload-photo',
  templateUrl: './join-upload-photo.component.html',
  styleUrls: ['./join-upload-photo.component.css'],
})
export class JoinUploadPhotoComponent {

  constructor(
              private photoService: PhotoService,
              private userService: UserService,
              private analytics: AnalyticsService,
              private router: Router) {
  }

  onPhotoUploadSuccess(photo: Photo): void {
    this.photoService.setProfilePhoto(photo.id).subscribe(() => {
      this.analytics.photoUpload();
      this.userService.getUserFromServer().subscribe();
      this.continueOnboarding();
    }, () => this.continueOnboarding());
  }

  skip(): void {
    this.continueOnboarding();
  }

  private continueOnboarding(): void {
    SharedService.showLoader.next(false);
    this.router.navigate(['/join-completion'], {queryParams: {step: 'prompts'}});
  }
}
