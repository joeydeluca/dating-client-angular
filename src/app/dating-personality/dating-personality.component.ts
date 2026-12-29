import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Title, Meta} from '@angular/platform-browser';
import {AnalyticsService} from '../services/analytics.service';
import {AuthService} from '../services/auth.service';
import {
  QUIZ_QUESTIONS,
  QUIZ_RESULTS,
  QuizQuestion,
  QuizResult,
  resultBySlug,
  scoreQuiz
} from './dating-personality.quiz';

const RESULT_KEY = 'us_quiz_result';
const ACTIVE_KEY = 'us_quiz_active';
const STEP_KEY = 'us_quiz_step';
const CHOICES_KEY = 'us_quiz_choices';
const SKIP_LANDING_KEY = 'us_quiz_skip_landing';
const FEATURE = 'personality_quiz';
const HOME_TITLE = 'Dating Personality Quiz | Ugly Schmucks';
const HOME_DESC = 'Take a free, funny dating personality quiz. No signup. See your type, share it, and meet people who care more about personality than looks.';

@Component({
  selector: 'dating-personality',
  templateUrl: './dating-personality.component.html',
  styleUrls: ['./dating-personality.component.css']
})
export class DatingPersonalityComponent implements OnInit, OnDestroy {
  questions: QuizQuestion[] = QUIZ_QUESTIONS;
  results: QuizResult[] = QUIZ_RESULTS;
  view: 'intro' | 'quiz' | 'result' = 'intro';
  step = 0;
  choices: number[] = [];
  result: QuizResult = null;
  ownResult = false;
  copied = false;
  loggedIn = false;
  slug = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private title: Title,
    private meta: Meta,
    private analytics: AnalyticsService,
    private auth: AuthService
  ) {}

  ngOnInit() {
    if (typeof document !== 'undefined') {
      document.body.classList.add('standalone-page');
    }
    this.loggedIn = !!this.auth.getAuthContext();
    this.route.paramMap.subscribe(params => {
      this.slug = params.get('slug') || '';
      this.copied = false;
      if (this.slug) {
        const found = resultBySlug(this.slug);
        if (!found) {
          this.router.navigate(['/404']);
          return;
        }
        this.result = found;
        this.view = 'result';
        this.ownResult = this.readOwnResult() === found.slug;
        this.applyResultMeta(found);
        if (!this.consumeFlag(SKIP_LANDING_KEY)) {
          this.analytics.featureLanding(FEATURE, {page: 'result', result: found.slug});
        }
      } else {
        this.result = null;
        this.ownResult = false;
        if (this.readFlag(ACTIVE_KEY)) {
          this.restoreQuiz();
          this.view = 'quiz';
        } else if (this.view !== 'quiz') {
          this.view = 'intro';
        }
        this.applyHomeMeta();
        if (this.view === 'intro') {
          this.analytics.featureLanding(FEATURE, {page: 'intro'});
        }
      }
    });
  }

  ngOnDestroy() {
    if (typeof document !== 'undefined') {
      document.body.classList.remove('standalone-page');
    }
  }

  get question(): QuizQuestion {
    return this.questions[this.step];
  }

  get progressLabel(): string {
    return 'Question ' + (this.step + 1) + ' of ' + this.questions.length;
  }

  get joinUrl(): string {
    // Keep the original landing UTMs intact; attribution is stored and sent with events.
    return '/#join';
  }

  start(source: string) {
    this.choices = [];
    this.step = 0;
    this.view = 'quiz';
    this.result = null;
    this.ownResult = false;
    this.clearOwnResult();
    this.writeFlag(ACTIVE_KEY);
    this.persistQuiz();
    this.analytics.featureStart(FEATURE, {start_source: source || 'intro'});
    if (this.slug) {
      this.router.navigate(['/dating-personality']);
    }
  }

  pick(index: number) {
    this.choices[this.step] = index;
    if (this.step < this.questions.length - 1) {
      this.step += 1;
      this.persistQuiz();
      return;
    }
    const scored = scoreQuiz(this.choices);
    this.result = scored;
    this.ownResult = true;
    this.view = 'result';
    this.writeOwnResult(scored.slug);
    this.clearQuizProgress();
    this.writeFlag(SKIP_LANDING_KEY);
    this.analytics.featureComplete(FEATURE, {result: scored.slug});
    this.router.navigate(['/dating-personality', scored.slug]);
  }

  back() {
    if (this.view !== 'quiz') {
      return;
    }
    if (this.step === 0) {
      this.view = 'intro';
      this.clearQuizProgress();
      this.analytics.featureLanding(FEATURE, {page: 'intro'});
      return;
    }
    this.step -= 1;
    this.persistQuiz();
  }

  retake() {
    this.start('retake');
  }

  share() {
    if (!this.result) {
      return;
    }
    const url = 'https://www.uglyschmucks.com/dating-personality/' + this.result.slug
      + '?utm_source=share&utm_medium=referral&utm_campaign=personality_quiz';
    const text = this.result.shareLine + ' Take it free: ' + url;
    const navAny: any = navigator;
    if (navAny.share) {
      navAny.share({title: this.result.name + ' | Ugly Schmucks', text: this.result.shareLine, url: url}).catch(() => {});
      this.analytics.featureShare(FEATURE, 'native', {result: this.result.slug});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => { this.copied = true; }, () => { this.copied = true; });
    } else {
      this.copied = true;
    }
    this.analytics.featureShare(FEATURE, 'copy', {result: this.result.slug});
  }

  cta(kind: string) {
    this.analytics.featureSignupClick(FEATURE, {
      result: this.result ? this.result.slug : 'intro',
      cta: kind || 'join'
    });
  }

  private applyHomeMeta() {
    this.setMeta(HOME_TITLE, HOME_DESC, 'https://www.uglyschmucks.com/dating-personality');
  }

  private applyResultMeta(result: QuizResult) {
    const title = result.name + ' | Dating Personality Quiz';
    const desc = result.tagline + ' Take the free Ugly Schmucks dating personality quiz and share your type.';
    this.setMeta(title, desc, 'https://www.uglyschmucks.com/dating-personality/' + result.slug);
  }

  private setMeta(title: string, desc: string, url: string) {
    this.title.setTitle(title);
    this.meta.updateTag({name: 'description', content: desc});
    this.meta.updateTag({property: 'og:title', content: title});
    this.meta.updateTag({property: 'og:description', content: desc});
    this.meta.updateTag({property: 'og:url', content: url});
    this.meta.updateTag({property: 'og:type', content: 'website'});
    this.meta.updateTag({property: 'og:site_name', content: 'Ugly Schmucks'});
    this.meta.updateTag({property: 'og:image', content: 'https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg'});
    this.meta.updateTag({name: 'twitter:card', content: 'summary_large_image'});
    this.meta.updateTag({name: 'twitter:title', content: title});
    this.meta.updateTag({name: 'twitter:description', content: desc});
    this.meta.updateTag({name: 'twitter:image', content: 'https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg'});
    const uglyLd = document.getElementById('ugly-jsonld');
    if (uglyLd) {
      uglyLd.remove();
    }
    let link = document.querySelector('link[rel=canonical]') as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
    let ld = document.getElementById('quiz-jsonld');
    if (!ld) {
      ld = document.createElement('script');
      ld.id = 'quiz-jsonld';
      (ld as HTMLScriptElement).type = 'application/ld+json';
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Ugly Schmucks Dating Personality Quiz',
      url: url,
      applicationCategory: 'LifestyleApplication',
      offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'}
    });
  }

  private readOwnResult(): string {
    try {
      return sessionStorage.getItem(RESULT_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  private writeOwnResult(slug: string) {
    try {
      sessionStorage.setItem(RESULT_KEY, slug);
    } catch (e) {}
  }

  private clearOwnResult() {
    try {
      sessionStorage.removeItem(RESULT_KEY);
    } catch (e) {}
  }

  private persistQuiz() {
    try {
      sessionStorage.setItem(STEP_KEY, String(this.step));
      sessionStorage.setItem(CHOICES_KEY, JSON.stringify(this.choices || []));
    } catch (e) {}
  }

  private restoreQuiz() {
    try {
      const step = parseInt(sessionStorage.getItem(STEP_KEY) || '0', 10);
      this.step = isNaN(step) ? 0 : Math.max(0, Math.min(this.questions.length - 1, step));
      const raw = sessionStorage.getItem(CHOICES_KEY);
      this.choices = raw ? JSON.parse(raw) : [];
    } catch (e) {
      this.step = 0;
      this.choices = [];
    }
  }

  private clearQuizProgress() {
    try {
      sessionStorage.removeItem(ACTIVE_KEY);
      sessionStorage.removeItem(STEP_KEY);
      sessionStorage.removeItem(CHOICES_KEY);
    } catch (e) {}
  }

  private writeFlag(key: string) {
    try {
      sessionStorage.setItem(key, '1');
    } catch (e) {}
  }

  private readFlag(key: string): boolean {
    try {
      return sessionStorage.getItem(key) === '1';
    } catch (e) {
      return false;
    }
  }

  private consumeFlag(key: string): boolean {
    const on = this.readFlag(key);
    try {
      sessionStorage.removeItem(key);
    } catch (e) {}
    return on;
  }
}
