import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Creative Co-working & Startup Studio, B1: work, interviews, meetings and projects with the Present Perfect,
// could/would and discourse markers. Prefix is `office_`. The requests are riddles: they never name the thing
// to tap.
export type OfficeSpeechKey =
  | 'office_welcome'
  | 'office_ask_deadline'
  | 'office_ask_meeting'
  | 'office_ask_idea'
  | 'office_ask_presentation'
  | 'office_ask_experience'
  | 'office_ask_teamwork'
  | 'office_done'
  | 'office_that_calendar'
  | 'office_that_clock'
  | 'office_that_table'
  | 'office_that_whiteboard'
  | 'office_that_screen'
  | 'office_that_microphone'
  | 'office_that_notes'
  | 'office_word_meeting'
  | 'office_word_deadline'
  | 'office_word_schedule'
  | 'office_word_idea'
  | 'office_word_experience'
  | 'office_word_teamwork'
  | 'office_word_presentation';

/** Mouth shapes from the vowels of each word, spread over the line; a pause between words. */
function cuesFor(phrase: string, ms: number): VisemeCue[] {
  const words = phrase.toLowerCase().match(/[a-zé']+/g) ?? [];
  const step = (ms / 1000 - 0.3) / Math.max(words.length, 1);
  const cues: VisemeCue[] = [];
  words.forEach((word, i) => {
    const vowels = word.match(/[aeéiouy]+/g) ?? [];
    const at = 0.1 + i * step;
    if (/^[bmp]/.test(word)) cues.push({ at, viseme: 'viseme_mbp' });
    else if (/^[fv]/.test(word)) cues.push({ at, viseme: 'viseme_fv' });
    vowels.slice(0, 2).forEach((v, j) => {
      const viseme = /[ou]/.test(v) ? 'viseme_oo' : v[0] === 'a' ? 'viseme_aa' : 'viseme_ee';
      cues.push({ at: at + 0.06 + (j * step) / 2, viseme });
    });
    cues.push({ at: at + step * 0.85, viseme: null });
  });
  return cues.sort((a, b) => a.at - b.at);
}

/** About 350 ms a word, never shorter than a single word needs. */
function line(key: OfficeSpeechKey, phrase: string): SpeechLine {
  const ms = Math.max(900, phrase.split(/\s+/).length * 350);
  return { src: `/audio/lesson1/${key}.mp3`, phrase, fallbackDurationMs: ms, cues: cuesFor(phrase, ms) };
}

const PHRASES: Record<OfficeSpeechKey, string> = {
  office_welcome:
    'Hi, I am Maya. Welcome to the studio! Today we could practice a job interview. First, where do we write our schedule? Show me the days of the month.',
  office_ask_deadline:
    'Yes, the calendar! That is our schedule for the week. Actually, the deadline has changed: it is at five today. What on the wall tells us the time?',
  office_ask_meeting:
    'Right, the clock! We have one hour before the deadline. Have you ever been to a team meeting? Show me where the team sits down together.',
  office_ask_idea:
    'Yes, the meeting table! In my opinion, a good meeting starts with an idea. Do you agree or disagree? Where would you draw your idea for everyone?',
  office_ask_presentation:
    'Great, the whiteboard! What a good idea. Now we could share it in a presentation. Where does the projector show our slides?',
  office_ask_experience:
    'Yes, the screen! Nice presentation. Now the interview: tell me about your experience. Have you ever worked in a team? Speak into the one on the long metal arm.',
  office_ask_teamwork:
    'Yes, the microphone! Great answer. I agree with you: we work better together. Where has the whole team stuck their colourful little papers?',
  office_done: 'Yes, the notes! Great teamwork! You have finished the interview, and I would love to work with you. Here is your work badge.',
  office_that_calendar: 'That is the calendar. It shows our schedule.',
  office_that_clock: 'That is the clock. It shows the deadline.',
  office_that_table: 'That is the meeting table.',
  office_that_whiteboard: 'That is the whiteboard, for our ideas.',
  office_that_screen: 'That is the screen, for the presentation.',
  office_that_microphone: 'That is the microphone. Not yet!',
  office_that_notes: 'Those are the team notes. Not yet!',
  office_word_meeting: 'Meeting.',
  office_word_deadline: 'Deadline.',
  office_word_schedule: 'Schedule.',
  office_word_idea: 'Idea.',
  office_word_experience: 'Experience.',
  office_word_teamwork: 'Teamwork.',
  office_word_presentation: 'Presentation.',
};

export const OFFICE_AUDIO_LINES = Object.fromEntries(
  (Object.entries(PHRASES) as [OfficeSpeechKey, string][]).map(([key, phrase]) => [key, line(key, phrase)]),
) as Record<OfficeSpeechKey, SpeechLine>;
