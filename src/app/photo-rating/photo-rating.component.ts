import {Component, OnInit, OnDestroy} from '@angular/core';
import {Title, Meta, DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../environments/environment';
import {AnalyticsService} from '../services/analytics.service';

@Component({
  selector: 'photo-rating',
  templateUrl: './photo-rating.component.html',
  styleUrls: ['./photo-rating.component.css']
})
export class PhotoRatingComponent implements OnInit, OnDestroy {
  previewUrl: SafeUrl | '' = '';
  scoring = false;
  error = '';
  result: any = null;
  shareNote = '';
  dragOver = false;
  private objectUrl = '';

  constructor(private title: Title, private meta: Meta, private http: HttpClient, private analytics: AnalyticsService, private sanitizer: DomSanitizer) {}

  ngOnInit() {
    if (typeof document !== 'undefined') document.body.classList.add('standalone-page');
    const pageTitle = 'Free Photo Rating | Ugly Schmucks';
    const desc = 'Upload a photo for a playful score and a kind comment about lighting, framing, and expression. Entertainment only — personality matters more here. Photos are deleted after scoring.';
    const url = 'https://www.uglyschmucks.com/photo-rating';
    this.title.setTitle(pageTitle);
    this.meta.updateTag({name: 'description', content: desc});
    this.meta.updateTag({property: 'og:title', content: pageTitle});
    this.meta.updateTag({property: 'og:description', content: desc});
    this.meta.updateTag({property: 'og:url', content: url});
    this.meta.updateTag({property: 'og:type', content: 'website'});
    this.meta.updateTag({name: 'twitter:card', content: 'summary'});
    this.meta.updateTag({name: 'twitter:title', content: pageTitle});
    this.meta.updateTag({name: 'twitter:description', content: desc});
    let link = document.querySelector('link[rel=canonical]') as HTMLLinkElement;
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = url;
    let ld = document.getElementById('photo-rating-jsonld');
    if (!ld) { ld = document.createElement('script'); ld.id = 'photo-rating-jsonld'; (ld as any).type = 'application/ld+json'; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Ugly Schmucks Photo Rating',
      url: url,
      applicationCategory: 'LifestyleApplication',
      offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'},
      description: desc
    });
    this.analytics.schmuckFix('photo_rating_viewed', {});
  }

  ngOnDestroy() {
    if (typeof document !== 'undefined') document.body.classList.remove('standalone-page');
    this.revokePreview();
  }

  onFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input && input.files && input.files.item(0);
    if (input) input.value = '';
    if (file) this.scoreFile(file);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragOver = false;
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.item(0);
    if (file) this.scoreFile(file);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.dragOver = true;
  }

  onDragLeave() { this.dragOver = false; }

  reset() {
    this.result = null;
    this.error = '';
    this.shareNote = '';
    this.revokePreview();
  }

  scoreFile(file: File) {
    this.error = '';
    this.result = null;
    this.shareNote = '';
    const type = (file.type || '').toLowerCase();
    const name = (file.name || '').toLowerCase();
    const jpegOrPng = type === 'image/jpeg' || type === 'image/png' || type === 'image/jpg'
      || /\.jpe?g$/.test(name) || /\.png$/.test(name);
    if (!jpegOrPng) {
      this.error = 'Please upload a JPEG or PNG photo.';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.error = 'Please use a photo smaller than 5 MB.';
      return;
    }
    this.revokePreview();
    this.objectUrl = URL.createObjectURL(file);
    this.previewUrl = this.sanitizer.bypassSecurityTrustUrl(this.objectUrl);
    this.scoring = true;
    this.analytics.schmuckFix('photo_rating_upload', {});
    const body = new FormData();
    body.append('file', file, file.name || 'photo.jpg');
    this.http.post<any>(environment.apiUrl + '/photo-rating', body).subscribe(r => {
      this.scoring = false;
      this.result = r;
      this.analytics.schmuckFix('photo_rating_result', {score: r && r.score});
    }, err => {
      this.scoring = false;
      const payload = err && err.error;
      if (err && err.status === 429) {
        this.error = 'That is enough ratings for now. Try again later.';
      } else if (payload && payload.error) {
        this.error = payload.error;
      } else if (typeof payload === 'string' && payload) {
        this.error = payload;
      } else {
        this.error = 'The photo rater is taking a break. Please try again in a minute.';
      }
    });
  }

  share() {
    if (!this.result) return;
    const text = 'I got ' + this.result.score + '/100 on the Ugly Schmucks photo rating — just for fun. Personality matters more: https://www.uglyschmucks.com/photo-rating';
    this.analytics.schmuckFix('photo_rating_share', {score: this.result.score});
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && nav.share) {
      nav.share({title: 'Ugly Schmucks Photo Rating', text: text, url: 'https://www.uglyschmucks.com/photo-rating'}).then(() => {
        this.shareNote = 'Shared without your photo.';
      }).catch(() => this.copyShare(text));
    } else {
      this.copyShare(text);
    }
  }

  signup() {
    this.analytics.schmuckFix('photo_rating_signup', {});
  }

  profileFix() {
    this.analytics.schmuckFix('photo_rating_profile_fix', {});
  }

  private copyShare(text: string) {
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      nav.clipboard.writeText(text).then(() => { this.shareNote = 'Copied a share note. Your photo stayed private.'; },
        () => { this.shareNote = text; });
    } else {
      this.shareNote = text;
    }
  }

  private revokePreview() {
    if (this.objectUrl) {
      try { URL.revokeObjectURL(this.objectUrl); } catch (e) {}
    }
    this.objectUrl = '';
    this.previewUrl = '';
  }
}
