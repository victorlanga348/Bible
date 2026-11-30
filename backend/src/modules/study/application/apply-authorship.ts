import type { BookAuthorship } from '../domain/book-authorship';
import type { StudyContent } from '../domain/study';

// Authorship is editorial information with bibliography, not a model inference
// or a claim that a nearby verse explicitly names the author of the whole book.
export function authorshipReadings(content: Pick<StudyContent, 'reading' | 'bookReading'>, authorship: BookAuthorship) {
  return {
    ...(content.reading === undefined ? {} : { reading: Object.freeze({ ...content.reading,
      answers: Object.freeze([Object.freeze({ kind: 'authorship' as const, text: authorship.summary, verseNumbers: Object.freeze([]) }),
        ...content.reading.answers.filter(answer => answer.kind !== 'authorship')]),
    }) }),
    ...(content.bookReading === undefined ? {} : { bookReading: Object.freeze({ ...content.bookReading,
      answers: Object.freeze([Object.freeze({ kind: 'authorship' as const, text: authorship.summary, references: Object.freeze([]) }),
        ...content.bookReading.answers.filter(answer => answer.kind !== 'authorship')]),
    }) }),
  };
}
