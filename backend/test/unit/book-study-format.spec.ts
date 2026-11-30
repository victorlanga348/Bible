import { readFileSync } from 'node:fs';
import { bookOutlineRanges, bookStudyMessages, bookStudyResponseFormat } from '../../src/infrastructure/book-study-prompt';
import type { CanonicalBookContent } from '../../src/modules/study/application/ports';

const canon = JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/jonah-book.json', 'utf8')) as CanonicalBookContent;

describe('Whole-book outline constraints after the out-of-range citation regression', () => {
  it.each([1, 4, 12, 13, 150])('covers all %i chapters exactly once in at most twelve ordered reading blocks', count => {
    const ranges = bookOutlineRanges(count);
    expect(ranges.length).toBeLessThanOrEqual(12);
    expect(ranges[0]!.fromChapter).toBe(1);
    expect(ranges.at(-1)!.toChapter).toBe(count);
    const covered = ranges.flatMap(range => Array.from({ length: range.toChapter - range.fromChapter + 1 }, (_, index) => range.fromChapter + index));
    expect(covered).toEqual(Array.from({ length: count }, (_, index) => index + 1));
  });

  it('restricts each provider outline alternative to references from its own chapter interval', () => {
    const schema = bookStudyResponseFormat(canon).json_schema.schema;
    const outline = schema.properties.outline;
    expect(outline.minItems).toBe(4); expect(outline.maxItems).toBe(4);
    expect(outline.items.anyOf).toHaveLength(4);
    for (const [index, variant] of outline.items.anyOf.entries()) {
      expect(variant.properties.fromChapter.enum).toEqual([index + 1]);
      expect(variant.properties.toChapter.enum).toEqual([index + 1]);
      expect(variant.properties.references.minItems).toBe(1);
      expect(variant.properties.references.items.properties.chapter.enum).toEqual([index + 1]);
      expect(variant.properties.references.items.properties.verse.minimum).toBe(1);
    }
  });

  it('requires six answers and permits an uncited absence of authorship only in the authorship answer', () => {
    const answers = bookStudyResponseFormat(canon).json_schema.schema.properties.answers;
    expect(answers.minItems).toBe(6); expect(answers.maxItems).toBe(6);
    expect(answers.items.anyOf.map(item => item.properties.kind.enum[0])).toEqual(['authorship', 'context', 'meaning', 'god', 'humanity', 'application']);
    for (const [index, variant] of answers.items.anyOf.entries()) {
      expect(variant.properties.references.minItems).toBe(index === 0 ? 0 : 1);
      expect(variant.properties.references.maxItems).toBe(12);
      expect(variant.properties.references.items.properties.chapter.enum).toEqual([1, 2, 3, 4]);
    }
  });

  it('sends the last canonical verse, source credits and the same outline constraints without unrelated account data', () => {
    const input = { ...canon, owner: 'technical-owner', notes: 'technical-private-note' };
    const messages = bookStudyMessages(input);
    const data = JSON.parse(messages[1]!.content) as { capitulos: CanonicalBookContent['chapters']; edicao: { attribution: string; licenseUrl: string }; intervalosDoPlano: unknown; formatoDaResposta: unknown };
    expect(data.capitulos).toEqual(canon.chapters);
    expect(data.capitulos.at(-1)!.verses.at(-1)!.number).toBe(11);
    expect(data.edicao).toEqual({ attribution: canon.attribution, licenseUrl: canon.licenseUrl });
    expect(data.intervalosDoPlano).toEqual(bookOutlineRanges(4));
    expect(data.formatoDaResposta).toEqual(bookStudyResponseFormat(canon).json_schema.schema);
    expect(JSON.stringify(messages)).not.toContain('technical-owner');
    expect(JSON.stringify(messages)).not.toContain('technical-private-note');
  });
});
