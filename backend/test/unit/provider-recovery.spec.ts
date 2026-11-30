import { readFileSync } from 'node:fs';
import { GenerateStructuredStudy } from '../../src/modules/study/application/generate-structured-study';
import { StudyGenerationBusyError } from '../../src/modules/study/application/errors';
import type { CanonicalBookContent, StudyCanonPort, StudySourcesPort, StudyReadingPort } from '../../src/modules/study/application/ports';
import { canonVerses } from '../helpers/canon';
import { studyContent } from '../helpers/study';

it.each(['GEN 1:1', 'JON'])('preserves provider recovery information for %s before collecting or persisting extra data', async reference => {
  const base = studyContent();
  const book = JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/jonah-book.json', 'utf8')) as CanonicalBookContent;
  const canon: StudyCanonPort = {
    load: async () => ({ reference: base.reference, passage: base.passage, chapter: { ...base.passage, verses: canonVerses.filter(v => v.bookCode === 'GEN' && v.chapter === 1) } }),
    loadBook: async () => book,
  };
  const sources: StudySourcesPort = { collect: jest.fn(), availability: jest.fn() };
  const error = Object.assign(new StudyGenerationBusyError(), { retryAfterSeconds: 30 });
  const reading: StudyReadingPort = { generate: async () => { throw error; }, generateBook: async () => { throw error; } };
  await expect(new GenerateStructuredStudy(canon, sources, reading).execute('porbr2018', reference, true)).rejects.toBe(error);
  expect(sources.collect).not.toHaveBeenCalled();
});
