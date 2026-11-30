import { Study } from '../../src/modules/study/domain/study';
import { studyView } from '../../src/modules/study/presentation/schemas';
import { CuratedBookAuthorship } from '../../src/modules/study/infrastructure/curated-book-authorship';
import { studyProps } from '../helpers/study';

const view = new Study(studyProps()).forDelivery({});
const authorship = new CuratedBookAuthorship().find('GEN')!;

it('accepts reviewed authorship and keeps historical responses without it valid', () => {
  expect(studyView.parse({ ...view, authorship }).authorship).toEqual(authorship);
  expect(studyView.parse(view)).not.toHaveProperty('authorship');
});

it.each([
  { bookCode: 'XX' }, { bookCode: 'GEN4' }, { bookCode: 'gen' }, { summary: '' }, { summary: '  ' },
  { classification: 'certain' }, { catalogVersion: '' }, { sources: [] },
  { sources: [{ title: '', url: 'https://www.esv.org/' }] },
  { sources: [{ title: 'Technical source', url: 'javascript:alert(1)' }] },
  { sources: [{ title: 'Technical source', url: 'http://example.test/authorship' }] },
  { sources: [{ title: 'Technical source', url: 'ftp://example.test/authorship' }] },
  { unexpected: 'field' },
])('rejects invalid authorship metadata %#', change => {
  expect(studyView.safeParse({ ...view, authorship: { ...authorship, ...change } }).success).toBe(false);
});
