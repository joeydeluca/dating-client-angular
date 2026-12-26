import {Component, Input, OnInit} from '@angular/core';
import {
  PROFILE_PROMPTS,
  MAX_PROMPT_ANSWERS,
  parseAboutMe,
  serializeAboutMe,
  PromptAnswer
} from '../../common/profile-prompts';

/**
 * Pick up to 3 personality prompts and answer them, plus an optional
 * free-text about-me. Used by onboarding (step 3) and update-profile.
 * The parent reads the serialized aboutMe value via serialize().
 */
@Component({
  selector: 'prompt-answers',
  template: `
    <div class="prompt-answers">
      <p class="text-muted small mb-2">
        Pick up to {{maxPrompts}} prompts to answer — they show on your profile.
        <span *ngIf="selectedCount">({{selectedCount}}/{{maxPrompts}} picked)</span>
      </p>
      <div class="prompt-card" *ngFor="let prompt of prompts"
           [class.prompt-selected]="isSelected(prompt)"
           [class.prompt-disabled]="!isSelected(prompt) && selectedCount >= maxPrompts">
        <button type="button" class="prompt-toggle" (click)="toggle(prompt)"
                [disabled]="!isSelected(prompt) && selectedCount >= maxPrompts"
                [attr.aria-pressed]="isSelected(prompt)">
          <span class="prompt-check" aria-hidden="true">{{isSelected(prompt) ? '✓' : '+'}}</span>
          <span>{{prompt}}</span>
        </button>
        <div *ngIf="isSelected(prompt)" class="prompt-answer">
          <textarea class="form-control" rows="2" maxlength="500"
                    [(ngModel)]="answers[prompt]" [name]="'prompt-' + prompt"
                    placeholder="Your answer…"></textarea>
        </div>
      </div>
      <div class="form-group mt-3">
        <label for="prompt-about-me">About me <span class="text-muted">(optional)</span></label>
        <textarea id="prompt-about-me" class="form-control" rows="3" maxlength="2000"
                  [(ngModel)]="aboutMe" name="promptAboutMe"
                  placeholder="Anything else you want people to know?"></textarea>
      </div>
    </div>
  `,
  styles: [`
    .prompt-card {
      border: 1px solid #ddd;
      border-radius: 8px;
      margin-bottom: 0.6rem;
      background: #fff;
    }
    .prompt-card.prompt-selected { border-color: #c3105b; }
    .prompt-card.prompt-disabled { opacity: 0.5; }
    .prompt-toggle {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      width: 100%;
      min-height: 48px;
      padding: 0.7rem 0.9rem;
      background: none;
      border: 0;
      text-align: left;
      font-size: 1rem;
      cursor: pointer;
    }
    .prompt-toggle:disabled { cursor: not-allowed; }
    .prompt-check {
      flex: 0 0 auto;
      width: 26px;
      height: 26px;
      line-height: 24px;
      text-align: center;
      border-radius: 50%;
      border: 1px solid #c3105b;
      color: #c3105b;
      font-weight: bold;
    }
    .prompt-selected .prompt-check { background: #c3105b; color: #fff; }
    .prompt-answer { padding: 0 0.9rem 0.9rem; }
  `]
})
export class PromptAnswersComponent implements OnInit {
  /** Existing serialized aboutMe value to pre-fill from (edit mode). */
  @Input() initialValue: string;

  prompts = PROFILE_PROMPTS;
  maxPrompts = MAX_PROMPT_ANSWERS;
  answers: {[prompt: string]: string} = {};
  aboutMe = '';
  private selected: {[prompt: string]: boolean} = {};

  ngOnInit(): void {
    const parsed = parseAboutMe(this.initialValue);
    parsed.prompts.forEach(p => {
      this.selected[p.prompt] = true;
      this.answers[p.prompt] = p.answer;
    });
    this.aboutMe = parsed.aboutMe;
  }

  get selectedCount(): number {
    return this.prompts.filter(p => this.selected[p]).length;
  }

  isSelected(prompt: string): boolean {
    return !!this.selected[prompt];
  }

  toggle(prompt: string): void {
    if (this.selected[prompt]) {
      this.selected[prompt] = false;
    } else if (this.selectedCount < this.maxPrompts) {
      this.selected[prompt] = true;
      if (!this.answers[prompt]) {
        this.answers[prompt] = '';
      }
    }
  }

  /** True when the user typed at least one prompt answer or about-me text. */
  hasContent(): boolean {
    return this.serialize().trim().length > 0;
  }

  serialize(): string {
    const answered: PromptAnswer[] = this.prompts
      .filter(p => this.selected[p] && this.answers[p] && this.answers[p].trim())
      .map(p => ({prompt: p, answer: this.answers[p]}));
    return serializeAboutMe(answered, this.aboutMe);
  }
}
