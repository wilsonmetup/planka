const { expect } = require('chai');

const {
  buildQueries,
  cleanMarkdown,
  extractWords,
  getMarkedRanges,
  pickExcerpt,
  pickPreview,
  splitSections,
} = require('../../utils/search');

const getText = (parts) => parts.map(({ text }) => text).join('');
const getMarked = (parts) => parts.filter(({ isMatch }) => isMatch).map(({ text }) => text);

describe('utils/search', () => {
  it('extracts letters and digits, at most 10 words', () => {
    expect(extractWords(" l'articolo: qualità & tasks.py | ! ")).to.deep.equal([
      'l',
      'articolo',
      'qualità',
      'tasks',
      'py',
    ]);
    expect(extractWords('a '.repeat(30))).to.have.lengthOf(10);
    expect(extractWords(' :*&! ')).to.deep.equal([]);
  });

  it('requires every word and skips the common ones', () => {
    expect(
      buildQueries([
        { stem: "'pubblic'", exact: "'pubblicazione'" },
        { stem: '', exact: "'di'" },
        { stem: "'articol'", exact: "'artico':*" },
      ]),
    ).to.deep.equal({
      all: "('pubblic' | 'pubblicazione') & ('articol' | 'artico':*)",
      any: "('pubblic' | 'pubblicazione') | ('articol' | 'artico':*)",
    });
  });

  it('falls back to the last word when all are common, and to null without words', () => {
    expect(
      buildQueries([
        { stem: '', exact: "'come'" },
        { stem: '', exact: "'con':*" },
      ]),
    ).to.deep.equal({ all: "'con':*", any: "'con':*" });
    expect(buildQueries([])).to.equal(null);
  });

  it('splits on headings outside code, counting repeated titles', () => {
    const sections = splitSections(
      'intro\n# Uno\na\n```\n# non un titolo\n```\n## **Due** `x`\nb\n## Due x\nc',
    );

    expect(sections.map(({ title, occurrence }) => [title, occurrence])).to.deep.equal([
      ['', 0],
      ['Uno', 0],
      ['Due x', 0],
      ['Due x', 1],
    ]);
    expect(sections[1].body).to.include('# non un titolo');
  });

  it('drops empty sections and accepts missing text', () => {
    expect(splitSections(null)).to.deep.equal([]);
    expect(splitSections('# Solo titolo')).to.have.lengthOf(1);
  });

  it('cleans markdown and embedded images', () => {
    const cleaned = cleanMarkdown(
      '**forte** `codice` [testo](http://a.b) ![foto](data:image/png;base64,AAAA+/=)<br>\n| a | b |\n|---|---|\n| c | d |',
    );

    expect(cleaned).to.include('forte codice testo foto');
    expect(cleaned).to.include('a · b');
    expect(cleaned).to.not.match(/base64|http|---|<br>|\*\*/);
  });

  it('projects the marks on the original text and merges them', () => {
    const text = 'vedi tasks.py: articoli';

    expect(
      getMarkedRanges(text, [
        'vedi \uE000tasks\uE001 py  articoli',
        'vedi \uE000tasks\uE001 \uE000py\uE001  \uE000articoli\uE001',
      ]),
    ).to.deep.equal([
      [5, 10],
      [11, 13],
      [15, 23],
    ]);
  });

  it('gives no marks when the marked text has another length', () => {
    expect(getMarkedRanges('abc def', ['\uE000abc\uE001'])).to.deep.equal([]);
  });

  it('cuts the excerpt around the densest marks, on whole words', () => {
    const text = `alfa ${'riempitivo '.repeat(60)}beta gamma ${'coda '.repeat(60)}`;
    const beta = text.indexOf('beta');
    const parts = pickExcerpt(text, [
      [0, 4],
      [beta, beta + 4],
      [beta + 5, beta + 10],
    ]);

    expect(getMarked(parts)).to.deep.equal(['beta', 'gamma']);
    expect(getText(parts)).to.match(/^…riempitivo /);
    expect(getText(parts)).to.match(/coda…$/);
    expect(getText(parts).length).to.be.below(240);
  });

  it('keeps a short text whole and puts the excerpt on one line', () => {
    expect(pickExcerpt('uno\n\n due', [[0, 3]])).to.deep.equal([
      { text: 'uno', isMatch: true },
      { text: ' due', isMatch: false },
    ]);
  });

  it('starts a long preview near the first mark', () => {
    const text = `${'riga\n'.repeat(2000)}trovato\n${'riga\n'.repeat(2000)}`;
    const start = text.indexOf('trovato');
    const parts = pickPreview(text, [[start, start + 7]]);

    expect(getMarked(parts)).to.deep.equal(['trovato']);
    expect(getText(parts).length).to.be.below(4100);
  });
});
