/**
 * Personality prompts stored inside the existing `aboutMe` text field
 * (no schema change). Serialized format is human-readable:
 *
 *   My perfect Sunday…
 *   <answer, may span lines>
 *
 *   Two truths and a lie
 *   <answer>
 *
 *   About me
 *   <free text>
 *
 * Legacy profiles whose aboutMe contains none of the prompt headers
 * parse as plain free text and display unchanged.
 */
export const PROFILE_PROMPTS: string[] = [
  'My perfect Sunday…',
  'Two truths and a lie',
  "I'm looking for someone who…",
  'Unpopular opinion:',
  'Best compliment I ever got:'
];

export const MAX_PROMPT_ANSWERS = 3;

const ABOUT_ME_HEADER = 'About me';

export interface PromptAnswer {
  prompt: string;
  answer: string;
}

export interface ParsedAboutMe {
  prompts: PromptAnswer[];
  aboutMe: string;
}

export function parseAboutMe(raw: string): ParsedAboutMe {
  const result: ParsedAboutMe = {prompts: [], aboutMe: ''};
  if (!raw || !raw.trim()) {
    return result;
  }

  const headers = PROFILE_PROMPTS.concat([ABOUT_ME_HEADER]);
  const lines = raw.split('\n');
  let currentHeader: string = null;
  let buffer: string[] = [];
  const freeTextParts: string[] = [];

  const flush = () => {
    const text = buffer.join('\n').trim();
    buffer = [];
    if (!text) {
      return;
    }
    if (currentHeader && currentHeader !== ABOUT_ME_HEADER) {
      result.prompts.push({prompt: currentHeader, answer: text});
    } else {
      freeTextParts.push(text);
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (headers.indexOf(trimmed) !== -1) {
      flush();
      currentHeader = trimmed;
    } else {
      buffer.push(line);
    }
  }
  flush();

  result.aboutMe = freeTextParts.join('\n\n').trim();
  // Cap defensively in case stored text somehow has more than the UI allows.
  result.prompts = result.prompts.slice(0, MAX_PROMPT_ANSWERS);
  return result;
}

export function serializeAboutMe(prompts: PromptAnswer[], aboutMe: string): string {
  const answered = (prompts || [])
    .filter(p => p && p.answer && p.answer.trim())
    .slice(0, MAX_PROMPT_ANSWERS);
  const free = (aboutMe || '').trim();

  if (answered.length === 0) {
    // Free text only: store plain, identical to the legacy format.
    return free;
  }

  const sections = answered.map(p => p.prompt + '\n' + p.answer.trim());
  if (free) {
    sections.push(ABOUT_ME_HEADER + '\n' + free);
  }
  return sections.join('\n\n');
}
