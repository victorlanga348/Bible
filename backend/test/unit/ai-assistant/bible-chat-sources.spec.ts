import { LibraryBibleChatSources } from '../../../src/modules/ai-assistant/infrastructure/library-bible-chat-sources';
import type { CanonLibrary } from '../../../src/modules/biblical-canon/application/canon-library';
import { CanonDomainError } from '../../../src/modules/biblical-canon/domain/canon-domain-error';
import type { StudyLibrary } from '../../../src/modules/study/application/study-library';
import { canonVerses } from '../../helpers/canon';

it('distinguishes invalid canonical coordinates from a real infrastructure failure', async () => {
  const passage = jest.fn().mockRejectedValueOnce(new CanonDomainError()).mockRejectedValueOnce(new Error('Technical database failure'));
  const source = new LibraryBibleChatSources({ passage } as unknown as CanonLibrary, {} as StudyLibrary);
  const citation = { bookCode: 'GEN', chapter: 0, verse: 1 };
  await expect(source.verse(citation)).resolves.toBeNull(); await expect(source.verse(citation)).rejects.toThrow('Technical database failure');
});
it('uses the saved passage reading when present without sharing unrelated private fields', async () => {
  const verses = canonVerses.filter(v => v.bookCode === 'GEN').map(v => ({ number: v.number, text: v.text }));
  const read = jest.fn(async () => ({ id: 'technical-study', version: 2, reference: { normalized: 'GEN 1:1', chapter: 1 },
    passage: { verses: [] }, reading: { context: { verses }, answers: [{ kind: 'context', text: 'Technical saved reading answer.' }] },
    ownerId: 'must-not-be-shared', notes: 'must-not-be-shared', authorship: { summary: 'Technical editorial metadata.', classification: 'traditional' },
  }));
  const source = new LibraryBibleChatSources({} as CanonLibrary, { read } as unknown as StudyLibrary);
  const result = await source.study('owner', 'technical-study', 2); expect(result.chapters[0]?.verses).toEqual(verses);
  expect(result.answers).toEqual([{ kind: 'context', text: 'Technical saved reading answer.' }]); expect(JSON.stringify(result)).not.toContain('must-not-be-shared');
  expect(read).toHaveBeenCalledWith('owner', 'technical-study', 2);
});
