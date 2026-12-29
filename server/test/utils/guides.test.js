const { expect } = require('chai');

const {
  canMovePage,
  normalizeTitle,
  normalizeLabels,
  planRevision,
  MAX_ATTACHMENT_SIZE,
  classifyAttachment,
  buildAttachmentDir,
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

  describe('attachments', () => {
    const text = Buffer.from('perché no');

    it('allows files up to 2 MB', () => {
      expect(MAX_ATTACHMENT_SIZE).to.equal(2097152);
    });

    it('recognizes PDF, PNG and JPEG by their content', () => {
      expect(classifyAttachment('application/pdf', 'a.PDF', text)).to.deep.equal({
        extension: 'pdf',
        mimeType: 'application/pdf',
      });
      expect(classifyAttachment('image/png', 'a.png', text)).to.deep.equal({
        extension: 'png',
        mimeType: 'image/png',
      });
      expect(classifyAttachment('image/jpeg', 'a.jpeg', text)).to.deep.equal({
        extension: 'jpg',
        mimeType: 'image/jpeg',
      });
    });

    it('declares the encoding of text files', () => {
      expect(classifyAttachment(undefined, 'a.txt', text)).to.deep.equal({
        extension: 'txt',
        mimeType: 'text/plain; charset=utf-8',
      });
      expect(classifyAttachment(undefined, 'a.txt', Buffer.from([0x70, 0xe9]))).to.deep.equal({
        extension: 'txt',
        mimeType: 'text/plain; charset=windows-1252',
      });
    });

    it('accepts text that starts like a binary format', () => {
      expect(classifyAttachment('image/bmp', 'BMW.txt', text).extension).to.equal('txt');
    });

    it('rejects binary content named .txt', () => {
      expect(classifyAttachment('image/png', 'a.txt', Buffer.from([1, 0, 2]))).to.equal(null);
    });

    it('rejects other types, whatever the name says', () => {
      expect(classifyAttachment('image/gif', 'a.png', text)).to.equal(null);
      expect(classifyAttachment(undefined, 'a.pdf', text)).to.equal(null);
      expect(classifyAttachment(undefined, 'a.html', text)).to.equal(null);
      expect(classifyAttachment(undefined, 'a.svg', text)).to.equal(null);
      expect(classifyAttachment('image/png', 'a.exe', text)).to.equal(null);
      expect(classifyAttachment('image/png', undefined, text)).to.equal(null);
    });

    it('keeps the folder of an id distinct from longer ids', () => {
      expect(buildAttachmentDir('12')).to.equal('guide-attachment-12/');
    });
  });
});
