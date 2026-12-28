import {Component, OnInit, OnDestroy} from '@angular/core';
import {Title, Meta, DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {HttpClient} from '@angular/common/http';
import {ActivatedRoute} from '@angular/router';
import {AnalyticsService} from '../services/analytics.service';
import {environment} from '../../environments/environment';

/**
 * Public photo roast. Distinct from the text-based Profile Fix
 * "Roast my profile" tool. Photos are posted for scoring and are not kept.
 */
@Component({
  selector: 'photo-roast',
  templateUrl: './photo-roast.component.html',
  styleUrls: ['./photo-roast.component.css']
})
export class PhotoRoastComponent implements OnInit, OnDestroy {
  readonly titleText = 'Roast my photo';
  readonly desc = 'Upload a photo for a free comedy roast and a joke score. Sharp, silly, and personality still beats the picture.';
  previewUrl: SafeUrl | string = '';
  private previewObjectUrl = '';
  file: File = null;
  loading = false;
  error = '';
  result: any = null;
  sharedScore: number = null;
  copied = false;
  canNativeShare = false;
  provider = 'our AI provider';
  scoringEnabled = true;
  dragOver = false;
  private started = false;
  readonly feature = 'photo_roast';
  readonly shareNetworks = [
    {id: 'x', label: 'X'},
    {id: 'facebook', label: 'Facebook'},
    {id: 'whatsapp', label: 'WhatsApp'},
    {id: 'reddit', label: 'Reddit'},
    {id: 'linkedin', label: 'LinkedIn'}
  ];

  constructor(
    private title: Title,
    private meta: Meta,
    private http: HttpClient,
    private route: ActivatedRoute,
    private analytics: AnalyticsService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    if (typeof document !== 'undefined') document.body.classList.add('standalone-page');
    this.canNativeShare = typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function';
    this.title.setTitle(this.titleText + ' | Ugly Schmucks');
    this.meta.updateTag({name: 'description', content: this.desc});
    const url = 'https://www.uglyschmucks.com/photo-roast';
    this.meta.updateTag({property: 'og:title', content: this.titleText + ' | Ugly Schmucks'});
    this.meta.updateTag({property: 'og:description', content: this.desc});
    this.meta.updateTag({property: 'og:url', content: url});
    this.meta.updateTag({property: 'og:type', content: 'website'});
    this.meta.updateTag({property: 'og:site_name', content: 'Ugly Schmucks'});
    this.meta.updateTag({name: 'twitter:card', content: 'summary'});
    this.meta.updateTag({name: 'twitter:title', content: this.titleText + ' | Ugly Schmucks'});
    this.meta.updateTag({name: 'twitter:description', content: this.desc});
    let link = document.querySelector('link[rel=canonical]') as HTMLLinkElement;
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = url;
    let ld = document.getElementById('photo-roast-jsonld');
    if (!ld) { ld = document.createElement('script'); ld.id = 'photo-roast-jsonld'; (ld as any).type = 'application/ld+json'; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {'@type': 'WebApplication', name: 'Ugly Schmucks Photo Roast', url: url, applicationCategory: 'LifestyleApplication',
          offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'}},
        {'@type': 'FAQPage', mainEntity: [
          {'@type': 'Question', name: 'Is the photo roast free?',
            acceptedAnswer: {'@type': 'Answer', text: 'Yes. Upload a photo for a free silly roast and entertainment score. No signup required.'}},
          {'@type': 'Question', name: 'Do you keep my photo?',
            acceptedAnswer: {'@type': 'Answer', text: 'No. The photo is sent to our server and AI provider only to write the roast, then deleted immediately.'}},
          {'@type': 'Question', name: 'Is the score scientific?',
            acceptedAnswer: {'@type': 'Answer', text: 'No. The score is entertainment, not a measurement of looks or worth.'}}
        ]}
      ]
    });
    const uglyLd = document.getElementById('ugly-jsonld');
    if (uglyLd) uglyLd.remove();
    this.analytics.featureLanding(this.feature);
    this.route.queryParamMap.subscribe(q => {
      const raw = q.get('score');
      const n = raw ? parseInt(raw, 10) : NaN;
      this.sharedScore = (!isNaN(n) && n >= 1 && n <= 100) ? n : null;
    });
    this.http.get<any>(environment.apiUrl + '/photo-roast/status').subscribe(s => {
      if (s && s.provider && String(s.provider).indexOf('mock') === -1) this.provider = s.provider;
      this.scoringEnabled = !s || s.enabled !== false;
    }, () => {});
  }

  ngOnDestroy() {
    if (typeof document !== 'undefined') document.body.classList.remove('standalone-page');
    this.clearPreview();
  }

  onFile(ev: any) {
    const f = ev && ev.target && ev.target.files && ev.target.files[0];
    this.takeFile(f);
  }

  onDrop(ev: DragEvent) {
    ev.preventDefault();
    this.dragOver = false;
    const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    this.takeFile(f);
  }

  takeFile(f: File) {
    this.error = '';
    this.result = null;
    this.copied = false;
    if (!f) return;
    const name = (f.name || '').toLowerCase();
    const type = (f.type || '').toLowerCase();
    const okType = type === 'image/jpeg' || type === 'image/png' || /\.jpe?g$/.test(name) || /\.png$/.test(name);
    if (!okType) {
      this.error = 'Please upload a JPEG or PNG photo.';
      this.file = null;
      this.clearPreview();
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      this.error = 'That photo is too large. Please use a JPEG or PNG under 5 MB.';
      this.file = null;
      this.clearPreview();
      return;
    }
    this.file = f;
    this.clearPreview();
    this.previewObjectUrl = URL.createObjectURL(f);
    this.previewUrl = this.sanitizer.bypassSecurityTrustUrl(this.previewObjectUrl);
    if (!this.started) {
      this.started = true;
      this.analytics.featureStart(this.feature, {file_kind: type === 'image/png' ? 'png' : 'jpeg'});
    }
  }

  roast() {
    if (!this.file || this.loading) return;
    if (!this.started) {
      this.started = true;
      this.analytics.featureStart(this.feature, {file_kind: 'jpeg'});
    }
    this.loading = true;
    this.error = '';
    this.result = null;
    const body = new FormData();
    body.append('file', this.file, this.file.name || 'photo.jpg');
    this.http.post<any>(environment.apiUrl + '/photo-roast', body).subscribe(r => {
      this.loading = false;
      this.result = r;
      this.analytics.featureComplete(this.feature, {
        score: r && r.score,
        face_found: r && r.faceFound === false ? 'no' : 'yes'
      });
    }, err => {
      this.loading = false;
      const msg = err && err.error && (err.error.message || err.error.error);
      if (err && err.status === 429) this.error = msg || 'Easy there. Try another roast in a bit.';
      else if (err && err.status === 413) this.error = 'That photo is too large. Please use a JPEG or PNG under 5 MB.';
      else this.error = msg || 'The roast booth hiccuped. Try another photo in a minute.';
    });
  }

  shareUrl(): string {
    const score = this.result && this.result.score ? this.result.score : '';
    return 'https://www.uglyschmucks.com/photo-roast?score=' + score
      + '&utm_source=share&utm_medium=referral&utm_campaign=photo_roast';
  }

  shareText(): string {
    const score = this.result && this.result.score ? this.result.score : '';
    return 'I got roasted ' + score + '/100 on the Ugly Schmucks photo roast. Comedy only — personality > looks.';
  }

  shareHref(method: string): string {
    const url = this.shareUrl();
    const text = this.shareText();
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(text);
    const encodedBoth = encodeURIComponent(text + ' Try yours: ' + url);
    if (method === 'x') return 'https://twitter.com/intent/tweet?text=' + encodedText + '&url=' + encodedUrl;
    if (method === 'facebook') return 'https://www.facebook.com/sharer/sharer.php?u=' + encodedUrl;
    if (method === 'whatsapp') return 'https://wa.me/?text=' + encodedBoth;
    if (method === 'reddit') return 'https://www.reddit.com/submit?url=' + encodedUrl + '&title=' + encodedText;
    if (method === 'linkedin') return 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodedUrl;
    return url;
  }

  trackShare(method: string) {
    if (!this.result) return;
    this.analytics.featureShare(this.feature, method, {score: this.result.score});
  }

  copyShare() {
    if (!this.result) return;
    const text = this.shareText() + ' Try yours: ' + this.shareUrl();
    this.trackShare('copy');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => { this.copied = true; }).catch(() => { this.copied = false; });
      return;
    }
    this.copied = false;
  }

  nativeShare() {
    if (!this.result || !(navigator as any).share) return;
    const score = this.result.score;
    (navigator as any).share({
      title: 'My Ugly Schmucks photo roast',
      text: this.shareText(),
      url: this.shareUrl()
    }).catch(() => {});
    this.analytics.featureShare(this.feature, 'native', {score: score});
  }

  signup(ev?: Event) {
    if (ev) ev.preventDefault();
    this.analytics.featureSignupClick(this.feature, {cta: 'join'});
    window.location.href = '/#join';
  }

  reset() {
    this.result = null;
    this.error = '';
    this.file = null;
    this.copied = false;
    this.started = false;
    this.clearPreview();
  }

  private clearPreview() {
    if (this.previewObjectUrl) {
      try { URL.revokeObjectURL(this.previewObjectUrl); } catch (e) {}
      this.previewObjectUrl = '';
      this.previewUrl = '';
    }
  }
}
