import {Component, OnInit, OnDestroy} from '@angular/core';
import {Title, Meta, DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {HttpClient} from '@angular/common/http';
import {ActivatedRoute} from '@angular/router';
import {AnalyticsService} from '../services/analytics.service';
import {environment} from '../../environments/environment';

/**
 * Public photo roast. Distinct from the text-based Profile Fix
 * "Roast my profile" tool. Scoring does not keep the photo. A photo is
 * stored only if the user chooses to share it.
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
  preparing = false;
  error = '';
  result: any = null;
  sharedScore: number = null;
  sharedView = false;
  sharedPhotoUrl: SafeUrl | string = '';
  shareToken = '';
  shareMode: '' | 'photo' | 'score' = '';
  confirmPhotoShare = false;
  sharing = false;
  shareEnabled = false;
  shareRetentionDays = 30;
  copied = false;
  canNativeShare = false;
  isMobile = typeof navigator !== 'undefined' && this.detectMobile();
  provider = 'our AI provider';
  scoringEnabled = true;
  dragOver = false;
  private started = false;
  private pickSeq = 0;
  readonly feature = 'photo_roast';
  // Prepared uploads are shrunk to at most this many bytes. The API's nginx
  // proxy historically rejected bodies over 1 MB with an HTML error page
  // (no CORS headers, so the browser hid the real 413 behind a generic
  // failure), which broke most full-size phone photos. Staying well under
  // 1 MB makes the roast work regardless of proxy limits, and it is also
  // faster on mobile data. The server re-checks at 5 MB.
  readonly maxBytes = 900 * 1024;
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
            acceptedAnswer: {'@type': 'Answer', text: 'Scoring does not keep the photo. It is stored only if you choose to share it. Anyone with that link can view it for 30 days, then it is deleted.'}},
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
      const token = q.get('share') || '';
      if (/^[A-Za-z0-9_-]{32}$/.test(token)) this.loadShare(token);
    });
    this.http.get<any>(environment.apiUrl + '/photo-roast/status').subscribe(s => {
      if (s && s.provider && String(s.provider).indexOf('mock') === -1) this.provider = s.provider;
      this.scoringEnabled = !s || s.enabled !== false;
      this.shareEnabled = !!(s && s.shareEnabled);
      if (s && s.shareRetentionDays) this.shareRetentionDays = s.shareRetentionDays;
    }, () => {});
  }

  ngOnDestroy() {
    if (typeof document !== 'undefined') document.body.classList.remove('standalone-page');
    this.clearPreview();
  }

  onFile(ev: any) {
    const input = ev && ev.target;
    const f = input && input.files && input.files[0];
    this.takeFile(f);
    if (input) input.value = '';
  }

  onDrop(ev: DragEvent) {
    ev.preventDefault();
    this.dragOver = false;
    const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    this.takeFile(f);
  }

  openGallery(input: HTMLInputElement) {
    if (input) input.click();
  }

  takeFile(f: File) {
    this.error = '';
    this.result = null;
    this.copied = false;
    this.shareMode = '';
    this.shareToken = '';
    this.confirmPhotoShare = false;
    if (!f) return;
    const seq = ++this.pickSeq;
    this.preparing = true;
    this.preparePhoto(f).then(prepared => {
      if (seq !== this.pickSeq) return;
      this.preparing = false;
      this.file = prepared;
      this.clearPreview();
      this.previewObjectUrl = URL.createObjectURL(prepared);
      this.previewUrl = this.sanitizer.bypassSecurityTrustUrl(this.previewObjectUrl);
      const type = (prepared.type || '').toLowerCase();
      if (!this.started) {
        this.started = true;
        this.analytics.featureStart(this.feature, {file_kind: type === 'image/png' ? 'png' : 'jpeg'});
      }
    }).catch(err => {
      if (seq !== this.pickSeq) return;
      this.preparing = false;
      this.file = null;
      this.clearPreview();
      this.error = (err && err.message) || 'Please upload a JPEG or PNG photo.';
    });
  }

  roast() {
    if (!this.file || this.loading || this.preparing) return;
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
      else if (err && err.status === 413) this.error = 'That photo was too large to upload. Try a smaller photo.';
      // Status 0 = the browser could not read the response at all (network
      // drop, or a proxy error page without CORS headers). It is not the
      // photo's fault, so do not tell the user to pick another one.
      else if (!err || !err.status) this.error = 'The upload did not get through. Check your connection and tap Roast again.';
      else this.error = msg || 'The roast booth hiccuped. Try again in a minute.';
    });
  }

  shareUrl(): string {
    const origin = (typeof location !== 'undefined' && location.origin) ? location.origin : 'https://www.uglyschmucks.com';
    const utm = '&utm_source=share&utm_medium=referral&utm_campaign=photo_roast';
    if (this.shareMode === 'photo' && this.shareToken) {
      return origin + '/photo-roast?share=' + this.shareToken + utm;
    }
    const score = this.result && this.result.score ? this.result.score : '';
    return origin + '/photo-roast?score=' + score + utm;
  }

  chooseScoreShare() {
    this.shareMode = 'score';
    this.confirmPhotoShare = false;
    this.shareToken = '';
    this.copied = false;
  }

  askPhotoShare() {
    if (!this.shareEnabled || !this.file || !this.result) return;
    this.confirmPhotoShare = true;
    this.error = '';
  }

  cancelPhotoShare() {
    this.confirmPhotoShare = false;
  }

  confirmSharePhoto() {
    if (!this.file || !this.result || this.sharing) return;
    if (!this.result.shareProof) {
      this.error = 'This roast can no longer be shared with the photo. Roast it again.';
      return;
    }
    this.sharing = true;
    this.error = '';
    const body = new FormData();
    body.append('file', this.file, this.file.name || 'photo.jpg');
    body.append('shareProof', this.result.shareProof);
    body.append('result', JSON.stringify(this.shareResultPayload()));
    body.append('consent', 'true');
    this.http.post<any>(environment.apiUrl + '/photo-roast/share', body).subscribe(r => {
      this.sharing = false;
      this.confirmPhotoShare = false;
      this.shareToken = r && r.token ? r.token : '';
      this.shareMode = this.shareToken ? 'photo' : '';
      if (!this.shareToken) this.error = 'Photo sharing is unavailable right now. You can still share the score.';
    }, err => {
      this.sharing = false;
      const msg = err && err.error && (err.error.message || err.error.error);
      this.error = msg || 'Photo sharing is unavailable right now. You can still share the score.';
    });
  }

  private shareResultPayload() {
    const r = this.result || {};
    return {
      score: r.score,
      headline: r.headline,
      jokes: r.jokes,
      pose: r.pose,
      expression: r.expression,
      background: r.background,
      lighting: r.lighting,
      framing: r.framing,
      faceFound: r.faceFound
    };
  }

  private loadShare(token: string) {
    this.http.get<any>(environment.apiUrl + '/photo-roast/share/' + token).subscribe(share => {
      if (!share) return;
      this.sharedView = true;
      this.result = share;
      this.sharedScore = null;
      this.sharedPhotoUrl = environment.apiUrl + '/photo-roast/share/' + token + '/photo';
      const title = 'Photo roast ' + share.score + '/100 | Ugly Schmucks';
      const desc = (share.headline || 'A shared photo roast') + ' Comedy only. Personality still beats the picture.';
      const page = ((typeof location !== 'undefined' && location.origin) ? location.origin : 'https://www.uglyschmucks.com')
        + '/photo-roast?share=' + token;
      this.title.setTitle(title);
      this.meta.updateTag({name: 'description', content: desc});
      this.meta.updateTag({property: 'og:title', content: title});
      this.meta.updateTag({property: 'og:description', content: desc});
      this.meta.updateTag({property: 'og:url', content: page});
      this.meta.updateTag({property: 'og:image', content: environment.apiUrl + '/photo-roast/share/' + token + '/photo'});
      this.meta.updateTag({name: 'twitter:card', content: 'summary_large_image'});
      this.meta.updateTag({name: 'twitter:image', content: environment.apiUrl + '/photo-roast/share/' + token + '/photo'});
    }, () => {
      this.error = 'That roast link is gone or expired.';
    });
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
    this.pickSeq++;
    this.result = null;
    this.error = '';
    this.file = null;
    this.copied = false;
    this.started = false;
    this.preparing = false;
    this.shareMode = '';
    this.shareToken = '';
    this.confirmPhotoShare = false;
    this.sharing = false;
    this.clearPreview();
  }

  private detectMobile(): boolean {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const iPadOs = navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1;
    return /Android|iPhone|iPad|iPod/i.test(ua) || iPadOs;
  }

  private preparePhoto(f: File): Promise<File> {
    const name = (f.name || '').toLowerCase();
    const type = (f.type || '').toLowerCase();
    const jpegOrPng = type === 'image/jpeg' || type === 'image/jpg' || type === 'image/pjpeg'
      || type === 'image/png' || /\.jpe?g$/.test(name) || /\.png$/.test(name);
    const looksLikeImage = jpegOrPng || type.indexOf('image/') === 0
      || /\.(heic|heif|webp|gif|bmp|jfif)$/.test(name) || (!type && !name);
    if (!looksLikeImage) {
      return Promise.reject(new Error('Please upload a photo (JPEG, PNG, or a phone photo).'));
    }
    // Always decode, downscale, and re-encode as JPEG -- even a JPEG/PNG
    // that is already under the old 5 MB limit. Full-size phone photos
    // (1-5 MB, huge dimensions, EXIF rotation, CMYK/progressive variants)
    // used to be sent untouched and were rejected by the API proxy's
    // 1 MB body limit. Re-encoding also strips EXIF/GPS.
    return this.decodeToCanvas(f)
      .then(canvas => this.canvasToJpegFile(canvas, f.name))
      .catch(err => {
        // If this browser cannot decode the photo (e.g. HEIC on desktop
        // Chrome) but it is already a small JPEG/PNG, send it as-is and
        // let the server judge it.
        if (jpegOrPng && f.size > 0 && f.size <= this.maxBytes) return f;
        throw err;
      });
  }

  private decodeToCanvas(f: File): Promise<HTMLCanvasElement> {
    const draw = (source: CanvasImageSource, width: number, height: number) => {
      if (!width || !height || width < 32 || height < 32) {
        throw new Error('That photo is too small. Try a clearer photo.');
      }
      const maxEdge = 1600;
      let w = width;
      let h = height;
      if (w > maxEdge || h > maxEdge) {
        const scale = maxEdge / Math.max(w, h);
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('That photo could not be prepared. Please try a JPEG or PNG.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(source, 0, 0, w, h);
      return canvas;
    };

    const viaImage = () => new Promise<HTMLCanvasElement>((resolve, reject) => {
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => {
        try {
          resolve(draw(img, img.naturalWidth || img.width, img.naturalHeight || img.height));
        } catch (e) {
          reject(e);
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('That photo could not be read. Please try a JPEG or PNG, or take a new photo.'));
      };
      img.src = url;
    });

    const createBitmap = (window as any).createImageBitmap;
    if (typeof createBitmap === 'function') {
      return createBitmap(f, {imageOrientation: 'from-image'}).then((bitmap: ImageBitmap) => {
        try {
          const canvas = draw(bitmap, bitmap.width, bitmap.height);
          if (bitmap.close) bitmap.close();
          return canvas;
        } catch (e) {
          if (bitmap.close) bitmap.close();
          throw e;
        }
      }).catch(() => viaImage());
    }
    return viaImage();
  }

  private canvasToJpegFile(canvas: HTMLCanvasElement, originalName: string): Promise<File> {
    const qualities = [0.85, 0.78, 0.7, 0.62, 0.54, 0.46];
    const attempt = (index: number, current: HTMLCanvasElement): Promise<File> => {
      const quality = qualities[Math.min(index, qualities.length - 1)];
      return this.canvasToBlob(current, quality).then(blob => {
        if (blob.size <= this.maxBytes) {
          const base = (originalName || 'photo').replace(/\.[^.]+$/, '') || 'photo';
          return new File([blob], base + '.jpg', {type: 'image/jpeg'});
        }
        if (index < qualities.length - 1) return attempt(index + 1, current);
        if (current.width <= 640 && current.height <= 640) {
          throw new Error('That photo could not be shrunk enough. Please try another photo.');
        }
        const next = document.createElement('canvas');
        next.width = Math.max(1, Math.round(current.width * 0.8));
        next.height = Math.max(1, Math.round(current.height * 0.8));
        const ctx = next.getContext('2d');
        if (!ctx) throw new Error('That photo could not be prepared. Please try a JPEG or PNG.');
        ctx.drawImage(current, 0, 0, next.width, next.height);
        return attempt(Math.max(0, qualities.length - 3), next);
      });
    };
    return attempt(0, canvas);
  }

  private canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (canvas.toBlob) {
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error('That photo could not be prepared. Please try a JPEG or PNG.'));
        }, 'image/jpeg', quality);
        return;
      }
      try {
        const data = canvas.toDataURL('image/jpeg', quality);
        const parts = data.split(',');
        const bin = atob(parts[1] || '');
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(new Blob([arr], {type: 'image/jpeg'}));
      } catch (e) {
        reject(new Error('That photo could not be prepared. Please try a JPEG or PNG.'));
      }
    });
  }

  private clearPreview() {
    if (this.previewObjectUrl) {
      try { URL.revokeObjectURL(this.previewObjectUrl); } catch (e) {}
      this.previewObjectUrl = '';
      this.previewUrl = '';
    }
  }
}
