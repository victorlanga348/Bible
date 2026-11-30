import { readFileSync } from 'node:fs';
import { CuratedBookAuthorship } from '../../src/modules/study/infrastructure/curated-book-authorship';

const manifest = JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/manifest.json', 'utf8')) as { catalog: { code: string }[] };
const catalog = new CuratedBookAuthorship();
const bibliography = JSON.parse(readFileSync('test/fixtures/study-authorship/verified-sources.json', 'utf8')) as {
  sources: { url: string; http: number }[];
};

it.each(manifest.catalog)('provides documented authorship for admitted book $code', ({ code }) => {
  const result = catalog.find(code)!;
  expect(result.bookCode).toBe(code);
  expect(result.summary.trim().length).toBeGreaterThan(15);
  expect(['traditional', 'identified', 'multiple', 'unknown']).toContain(result.classification);
  expect(result.catalogVersion).toBe('biblical-authorship-v1');
  expect(result.sources.length).toBeGreaterThan(0);
  for (const source of result.sources) {
    const url = new URL(source.url);
    expect(url.protocol).toBe('https:');
    expect(['www.esv.org', 'www.sefaria.org', 'www.biblegateway.com']).toContain(url.hostname);
    expect(bibliography.sources.some(verified => verified.url === source.url && verified.http === 200)).toBe(true);
    expect(source.title.trim().length).toBeGreaterThan(5);
    expect(Object.isFrozen(source)).toBe(true);
  }
  expect(Object.isFrozen(result)).toBe(true);
  expect(Object.isFrozen(result.sources)).toBe(true);
  expect(result.sources.some(source => new URL(source.url).hostname === 'www.esv.org')).toBe(true);
});

it.each(['JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'LAM', 'JOB'])('backs the Jewish traditional attribution for %s with the traditional source, rather than only its anonymous-book introduction', code => {
  expect(catalog.find(code)!.sources.some(source => new URL(source.url).hostname === 'www.sefaria.org')).toBe(true);
});

it.each(['GEN', 'EXO', 'LEV', 'NUM', 'DEU'])('identifies Moses as the traditional author of %s without treating a missing signature as missing information', code => {
  const result = catalog.find(code)!;
  expect(result.summary).toMatch(/^Moisés/);
  expect(result.classification).toBe('traditional');
  expect(result.summary).not.toMatch(/não identifica|desconhecido/);
});

it('keeps genuinely uncertain and collective authorship distinct', () => {
  expect(catalog.find('HEB')).toMatchObject({ classification: 'unknown' });
  expect(catalog.find('HEB')!.summary).toMatch(/^O autor de Hebreus é desconhecido/);
  expect(catalog.find('PSA')).toMatchObject({ classification: 'multiple' });
  expect(catalog.find('PSA')!.summary).toContain('Davi não é o autor de toda a coleção');
  expect(catalog.find('PRO')).toMatchObject({ classification: 'multiple' });
  expect(catalog.find('PRO')!.summary).toMatch(/Agur.*Lemuel/);
  expect(catalog.find('REV')!.summary).toMatch(/^João é o autor humano/);
  expect(catalog.find('JOB')!.summary).toContain('não é consensual');
});

it.each(['XYZ', '__proto__', 'constructor', 'num', 'NUM 1:1', ''])('does not fabricate catalog entries for %s', input => {
  expect(catalog.find(input)).toBeUndefined();
});
