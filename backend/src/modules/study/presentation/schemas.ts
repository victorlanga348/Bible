import { z } from 'zod';

const identifier = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);
const text = z.string().regex(/\S/);
const positive = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const kind = z.enum(['immediate-context', 'book-argument', 'history-culture', 'authorship-audience-purpose', 'comparison', 'interpretations']);
const permission = z.enum(['allowed', 'pending', 'denied']);
const url = z.url({ protocol: /^https?$/ });
const authorshipView = z.strictObject({ bookCode: z.string().regex(/^[A-Z0-9]{3}$/), summary: text,
  classification: z.enum(['traditional', 'identified', 'multiple', 'unknown']), catalogVersion: text,
  sources: z.array(z.strictObject({ title: text, url: z.url({ protocol: /^https$/ }) })).min(1),
});
const readingAnswer = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('authorship'), text, verseNumbers: z.array(positive) }),
  z.strictObject({ kind: z.enum(['context', 'meaning', 'god', 'humanity', 'application']), text, verseNumbers: z.array(positive).min(1) }),
]);
const readingAnswers = z.array(readingAnswer).min(5).max(6).refine(answers => {
  const legacy = ['context', 'meaning', 'god', 'humanity', 'application'];
  const kinds = answers.length === 6 ? ['authorship', ...legacy] : legacy;
  return answers.every((answer, index) => answer.kind === kinds[index]);
});
const bookReference = z.strictObject({ chapter: positive, verse: positive });
const bookReadingView = z.strictObject({
  context: z.strictObject({ bookName: text, chapters: z.array(z.strictObject({ number: positive, verses: z.array(z.strictObject({ number: positive, text })).min(1) })).min(1), attribution: text, licenseUrl: url }),
  answers: z.array(z.strictObject({ kind: z.enum(['authorship', 'context', 'meaning', 'god', 'humanity', 'application']), text, references: z.array(bookReference).max(12) })).length(6),
  outline: z.array(z.strictObject({ fromChapter: positive, toChapter: positive, title: text, text, references: z.array(bookReference).min(1).max(12) })).min(1).max(12),
  modelId: text, promptVersion: text,
});
export const emptyQuery = z.strictObject({});
export const studyParams = z.strictObject({ id: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i).length(36) });
export const studyQuery = z.strictObject({ version: z.string().regex(/^\d+$/).transform(Number).pipe(positive).optional() });
export const createStudyBody = z.strictObject({ translationId: identifier, reference: text, guided: z.boolean().optional() });
export const reviseStudyBody = z.strictObject({ expectedVersion: positive, guided: z.boolean().optional() });
export const studyQuestionBody = z.strictObject({ studyVersion: positive,
  question: z.string().trim().min(1).refine(value => !/[\uD800-\uDFFF]|\p{Cc}/u.test(value) && new TextEncoder().encode(value).byteLength <= 500),
});
export const studyQuestionView = z.strictObject({ question: text, text, basis: z.enum(['scripture', 'authorship', 'insufficient-context']),
  references: z.array(z.strictObject({ chapter: positive, verse: positive, text })).max(12),
  modelId: text, promptVersion: text, authorship: authorshipView.optional(),
});
export const studyView = z.strictObject({
  id: studyParams.shape.id, version: positive, createdAt: z.iso.datetime(),
  authorship: authorshipView.optional(),
  reference: z.strictObject({ translationId: identifier, bookCode: z.string().regex(/^[A-Z0-9]{3}$/).length(3), chapter: positive, fromVerse: positive, toVerse: positive, normalized: text, scope: z.literal('book').optional() }),
  passage: z.strictObject({ verses: z.array(z.strictObject({ number: positive, text })).min(1), attribution: text, licenseUrl: url }),
  sections: z.array(z.strictObject({ kind, status: z.enum(['available', 'insufficient-evidence']), text, evidenceIds: z.array(identifier) })).length(6),
  evidence: z.array(z.strictObject({ excerptId: identifier, sourceId: identifier, locator: text, quote: text.nullable(), textSha256: z.string().regex(/^[a-fA-F0-9]{64}$/).length(64),
    attribution: text, rightsStatement: text, rightsUrl: url, availability: z.enum(['available', 'restricted', 'missing']),
    rightsSnapshot: z.strictObject({ ingest: permission, store: permission, index: permission, display: permission, quote: permission, sendToAi: permission }) })),
  interpretations: z.array(z.strictObject({ classification: z.enum(['documented-fact', 'inference', 'tradition', 'hypothesis']), text, evidenceIds: z.array(identifier) })),
  limitations: z.array(text),
  reading: z.strictObject({
    context: z.strictObject({ verses: z.array(z.strictObject({ number: positive, text })).min(1), attribution: text, licenseUrl: url }),
    answers: readingAnswers,
    modelId: text, promptVersion: text,
  }).optional(),
  bookReading: bookReadingView.optional(),
});
export const errorView = (code: string, message: string) => z.strictObject({ error: z.strictObject({ code: z.literal(code), message: z.literal(message) }) });
