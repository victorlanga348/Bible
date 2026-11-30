import type { StudyAuthorshipPort } from '../application/ports';
import type { BookAuthorship } from '../domain/book-authorship';

const esv = 'https://www.esv.org/resources/esv-global-study-bible/introduction-to-';
const tradition = (page: string) => ({ title: `Talmude Babilónico — Bava Batra ${page}`, url: `https://www.sefaria.org/Bava_Batra.${page}?lang=bi` });
function entry(bookCode: string, summary: string, classification: BookAuthorship['classification'], slug: string,
  additional: readonly BookAuthorship['sources'][number][] = []): BookAuthorship {
  return Object.freeze({ bookCode, summary, classification, catalogVersion: 'biblical-authorship-v1',
    sources: Object.freeze([{ title: 'Crossway — ESV Global Study Bible', url: `${esv}${slug}/` }, ...additional].map(source => Object.freeze(source))),
  });
}

// Original Portuguese summaries of the cited authorship introductions/traditions.
// Public facts and bibliography only; no copied commentary or network at runtime.
const catalog: readonly BookAuthorship[] = Object.freeze([
  entry('GEN', 'Moisés é tradicionalmente reconhecido como autor de Génesis, o primeiro livro do Pentateuco.', 'traditional', 'genesis'),
  entry('EXO', 'Moisés é tradicionalmente reconhecido como autor principal de Êxodo, um dos livros do Pentateuco.', 'traditional', 'exodus'),
  entry('LEV', 'Moisés é tradicionalmente reconhecido como autor de Levítico, um dos livros do Pentateuco.', 'traditional', 'leviticus'),
  entry('NUM', 'Moisés é tradicionalmente reconhecido como autor de Números, um dos cinco livros do Pentateuco.', 'traditional', 'numbers'),
  entry('DEU', 'Moisés é tradicionalmente reconhecido como autor de Deuteronómio. A narrativa da sua morte é distinguida, na tradição, da sua própria escrita.', 'traditional', 'genesis', [tradition('15a')]),
  entry('JOS', 'Josué, segundo a tradição judaica, com conclusão atribuída a Eleazar e Fineias. A redação final do livro não é identificada de forma consensual.', 'traditional', 'joshua', [tradition('14b'), tradition('15a')]),
  entry('JDG', 'Samuel, segundo a tradição judaica. O livro de Juízes não nomeia diretamente o seu autor.', 'traditional', 'judges', [tradition('14b')]),
  entry('RUT', 'Samuel, segundo a tradição judaica. O autor de Rute não é nomeado no próprio livro.', 'traditional', 'ruth', [tradition('14b')]),
  entry('1SA', 'Samuel, com conclusão por Natã e Gade, segundo a tradição judaica. Essa tradição distingue a escrita inicial da conclusão após a morte de Samuel.', 'traditional', '1-2-samuel', [tradition('15a')]),
  entry('2SA', 'Samuel, Natã e Gade são os nomes associados ao conjunto de Samuel pela tradição judaica; a conclusão é atribuída a Natã e Gade.', 'traditional', '1-2-samuel', [tradition('14b'), tradition('15a')]),
  entry('1KI', 'Jeremias, segundo a tradição judaica. A atribuição de 1 Reis é tradicional; o autor ou compilador não é identificado no livro.', 'traditional', '1-2-kings', [tradition('15a')]),
  entry('2KI', 'Jeremias, segundo a tradição judaica. A atribuição de 2 Reis é tradicional; o autor ou compilador não é identificado no livro.', 'traditional', '1-2-kings', [tradition('15a')]),
  entry('1CH', 'Esdras, com continuação atribuída a Neemias, segundo a tradição judaica. O compilador de Crónicas não é nomeado diretamente.', 'traditional', '1-2-chronicles', [tradition('15a')]),
  entry('2CH', 'Esdras, com continuação atribuída a Neemias, segundo a tradição judaica. O compilador de Crónicas não é nomeado diretamente.', 'traditional', '1-2-chronicles', [tradition('15a')]),
  entry('EZR', 'Esdras é o autor tradicionalmente associado ao livro, que reúne memórias suas e outros materiais. A identidade do compilador final é discutida.', 'traditional', 'ezra', [tradition('15a')]),
  entry('NEH', 'Neemias deixou memórias incorporadas no livro. A compilação final, ligada ao conjunto Esdras–Neemias, não deve ser atribuída integralmente a ele com certeza.', 'identified', 'nehemiah'),
  entry('EST', 'O autor de Ester é desconhecido. Mardoqueu é uma possibilidade sugerida, mas não uma identificação comprovada.', 'unknown', 'esther'),
  entry('JOB', 'Moisés é uma atribuição de uma tradição judaica antiga; a identidade do autor de Jó permanece desconhecida e essa atribuição não é consensual.', 'traditional', 'job', [tradition('14b')]),
  entry('PSA', 'Vários autores, entre eles Davi, Asafe, os filhos de Coré, Salomão e Moisés; há também salmos anónimos. Davi não é o autor de toda a coleção.', 'multiple', 'the-psalms'),
  entry('PRO', 'Salomão é o principal nome associado a Provérbios, mas a coleção também inclui palavras dos sábios, de Agur e de Lemuel, além de trabalho de compilação.', 'multiple', 'proverbs'),
  entry('ECC', 'Salomão é a atribuição tradicional de Eclesiastes. O texto apresenta o Pregador; a identificação desse personagem com Salomão é discutida.', 'traditional', 'ecclesiastes'),
  entry('SNG', 'Salomão é a atribuição tradicional de Cântico dos Cânticos. A relação do título com autoria, dedicação ou associação a Salomão é discutida.', 'traditional', 'the-song-of-solomon'),
  entry('ISA', 'Isaías, filho de Amoz, é o profeta ao qual o livro é atribuído.', 'traditional', 'isaiah'),
  entry('JER', 'Jeremias é o profeta associado ao livro; Baruque atuou como escriba de mensagens suas.', 'identified', 'jeremiah'),
  entry('LAM', 'Jeremias, segundo a tradição judaica. Lamentações não nomeia o autor, por isso a atribuição deve ser apresentada como tradicional.', 'traditional', 'lamentations', [tradition('15a')]),
  entry('EZK', 'Ezequiel é o profeta ao qual os relatos e mensagens do livro são atribuídos.', 'identified', 'ezekiel'),
  entry('DAN', 'Daniel é o autor tradicionalmente associado ao livro e às suas visões.', 'traditional', 'daniel'),
  entry('HOS', 'Oseias, o profeta a quem as mensagens do livro são atribuídas.', 'identified', 'hosea'),
  entry('JOL', 'Joel, o profeta identificado no início do livro; pouco se sabe sobre a sua biografia.', 'identified', 'joel'),
  entry('AMO', 'Amós, o profeta cujas palavras e visões são reunidas no livro.', 'identified', 'amos'),
  entry('OBA', 'Obadias, o profeta a quem a visão do livro é atribuída; a sua biografia não é conhecida.', 'identified', 'obadiah'),
  entry('JON', 'Jonas, filho de Amitai, é o autor tradicionalmente associado ao livro. Essa atribuição é discutida, pois a narrativa não declara diretamente quem a escreveu.', 'traditional', 'jonah', [{ title: 'Bible Gateway — Encyclopedia of the Bible: Book of Jonah', url: 'https://www.biblegateway.com/resources/encyclopedia-of-the-bible/Book-Jonah' }]),
  entry('MIC', 'Miqueias, o profeta cujas mensagens são reunidas no livro.', 'identified', 'micah'),
  entry('NAM', 'Naum, o profeta a quem a mensagem sobre Nínive é atribuída.', 'identified', 'nahum'),
  entry('HAB', 'Habacuque, o profeta apresentado no diálogo com Deus e na oração do livro.', 'identified', 'habakkuk'),
  entry('ZEP', 'Sofonias, o profeta identificado na abertura do livro.', 'identified', 'zephaniah'),
  entry('HAG', 'Ageu, o profeta cujas mensagens são registradas no livro.', 'identified', 'haggai'),
  entry('ZEC', 'Zacarias, o profeta e sacerdote associado às mensagens e visões do livro.', 'identified', 'zechariah'),
  entry('MAL', 'Malaquias, o profeta a quem a mensagem do livro é atribuída.', 'identified', 'malachi'),
  entry('MAT', 'Mateus, também chamado Levi, é o autor tradicionalmente associado a este Evangelho.', 'traditional', 'matthew'),
  entry('MRK', 'João Marcos é o autor tradicionalmente associado a este Evangelho, ligado ao testemunho do apóstolo Pedro.', 'traditional', 'mark'),
  entry('LUK', 'Lucas, companheiro de Paulo, é o autor tradicionalmente associado a este Evangelho e a Atos.', 'traditional', 'luke'),
  entry('JHN', 'João, filho de Zebedeu, é o autor tradicionalmente associado a este Evangelho.', 'traditional', 'john'),
  entry('ACT', 'Lucas é o autor tradicionalmente associado a Atos, continuação do Evangelho de Lucas.', 'traditional', 'acts'),
  entry('ROM', 'Paulo, o apóstolo identificado como remetente da carta aos Romanos.', 'identified', 'romans'),
  entry('1CO', 'Paulo, o apóstolo identificado como remetente da primeira carta aos Coríntios.', 'identified', '1-corinthians'),
  entry('2CO', 'Paulo, o apóstolo identificado como remetente da segunda carta aos Coríntios.', 'identified', '2-corinthians'),
  entry('GAL', 'Paulo, o apóstolo identificado como remetente da carta aos Gálatas.', 'identified', 'galatians'),
  entry('EPH', 'Paulo é o remetente apresentado na carta aos Efésios e o seu autor tradicional.', 'traditional', 'ephesians'),
  entry('PHP', 'Paulo, o apóstolo identificado como remetente da carta aos Filipenses.', 'identified', 'philippians'),
  entry('COL', 'Paulo é o remetente apresentado na carta aos Colossenses e o seu autor tradicional.', 'traditional', 'colossians'),
  entry('1TH', 'Paulo, o apóstolo identificado entre os remetentes da primeira carta aos Tessalonicenses.', 'identified', '1-thessalonians'),
  entry('2TH', 'Paulo é o remetente apresentado na segunda carta aos Tessalonicenses e o seu autor tradicional.', 'traditional', '2-thessalonians'),
  entry('1TI', 'Paulo é o remetente apresentado na primeira carta a Timóteo e o seu autor tradicional.', 'traditional', '1-timothy'),
  entry('2TI', 'Paulo é o remetente apresentado na segunda carta a Timóteo e o seu autor tradicional.', 'traditional', '2-timothy'),
  entry('TIT', 'Paulo é o remetente apresentado na carta a Tito e o seu autor tradicional.', 'traditional', 'titus'),
  entry('PHM', 'Paulo, o apóstolo identificado como remetente da carta a Filémon.', 'identified', 'philemon'),
  entry('HEB', 'O autor de Hebreus é desconhecido. A carta não deve ser atribuída a Paulo ou a outro nome como se houvesse identificação comprovada.', 'unknown', 'hebrews'),
  entry('JAS', 'Tiago, tradicionalmente identificado como irmão de Jesus e líder da igreja de Jerusalém.', 'traditional', 'james'),
  entry('1PE', 'Pedro, o apóstolo identificado como remetente da primeira carta de Pedro.', 'identified', '1-peter'),
  entry('2PE', 'Pedro é o remetente apresentado na segunda carta de Pedro e o seu autor tradicional.', 'traditional', '2-peter'),
  entry('1JN', 'João, filho de Zebedeu, é o autor tradicionalmente associado à primeira carta de João.', 'traditional', '1-3-john'),
  entry('2JN', 'João, tradicionalmente identificado com o ancião que escreve a segunda carta de João.', 'traditional', '1-3-john'),
  entry('3JN', 'João, tradicionalmente identificado com o ancião que escreve a terceira carta de João.', 'traditional', '1-3-john'),
  entry('JUD', 'Judas, tradicionalmente identificado como irmão de Tiago e de Jesus.', 'traditional', 'jude'),
  entry('REV', 'João é o autor humano identificado em Apocalipse; a tradição cristã associa-o ao apóstolo João. O livro apresenta Jesus Cristo como a origem da revelação.', 'traditional', 'revelation'),
]);

export class CuratedBookAuthorship implements StudyAuthorshipPort {
  find(bookCode: string): BookAuthorship | undefined { return catalog.find(record => record.bookCode === bookCode); }
}
