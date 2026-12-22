const { expect } = require('chai');

const {
  canMovePage,
  normalizeTitle,
  normalizeLabels,
  planRevision,
} = require('../../utils/guides');

const pages = [
  { id: '1', spaceId: '10', parentId: null },
  { id: '2', spaceId: '10', parentId: '1' },
  { id: '3', spaceId: '10', parentId: '2' },
  { id: '4', spaceId: '20', parentId: null },
];

describe('utils/guides', () => {
  describe('canMovePage', () => {
    it('allows the root of the space', () => {
      expect(canMovePage(pages, '3', null, '10')).to.equal(true);
    });

    it('allows a parent in the same space', () => {
      expect(canMovePage(pages, '3', '1', '10')).to.equal(true);
    });

    it('allows a parent for a page that does not exist yet', () => {
      expect(canMovePage(pages, null, '3', '10')).to.equal(true);
    });

    it('rejects a parent from another space', () => {
      expect(canMovePage(pages, '3', '4', '10')).to.equal(false);
    });

    it('rejects the page itself and its descendants', () => {
      expect(canMovePage(pages, '1', '1', '10')).to.equal(false);
      expect(canMovePage(pages, '1', '3', '10')).to.equal(false);
    });

    it('rejects a missing parent', () => {
      expect(canMovePage(pages, '3', '99', '10')).to.equal(false);
    });
  });

  describe('normalizeTitle', () => {
    it('trims and collapses whitespace', () => {
      expect(normalizeTitle('  Come \n funziona ')).to.equal('Come funziona');
    });

    it('rejects empty and too long titles', () => {
      expect(normalizeTitle('   ')).to.equal(null);
      expect(normalizeTitle('a'.repeat(256))).to.equal(null);
      expect(normalizeTitle('a'.repeat(255))).to.have.lengthOf(255);
    });
  });

  describe('normalizeLabels', () => {
    it('trims, lowercases and removes duplicates and empty values', () => {
      expect(normalizeLabels([' Worker', 'worker', '', 'Staging '])).to.deep.equal([
        'worker',
        'staging',
      ]);
    });

    it('rejects anything that is not a short list of short strings', () => {
      expect(normalizeLabels('worker')).to.equal(null);
      expect(normalizeLabels([1])).to.equal(null);
      expect(normalizeLabels(['a'.repeat(51)])).to.equal(null);
      expect(normalizeLabels(Array.from({ length: 21 }, (_, i) => `l${i}`))).to.equal(null);
    });
  });

  describe('planRevision', () => {
    const page = { version: 3, title: 'A', content: 'uno' };

    it('creates the next version when the text changes', () => {
      expect(planRevision(page, { content: 'due' }, 3)).to.deep.equal({
        version: 4,
        title: 'A',
        content: 'due',
      });
      expect(planRevision(page, { title: 'B' }, 3)).to.deep.equal({
        version: 4,
        title: 'B',
        content: 'uno',
      });
    });

    it('creates nothing when the text stays the same', () => {
      expect(planRevision(page, { title: 'A', content: 'uno' }, 3)).to.equal(null);
      expect(planRevision(page, {}, undefined)).to.equal(null);
    });

    it('reports a conflict when the page changed after it was opened', () => {
      expect(planRevision(page, { content: 'due' }, 2)).to.equal('conflict');
      expect(planRevision(page, { content: 'due' }, undefined)).to.equal('conflict');
    });
  });
});
