const { expect } = require('chai');

const {
  canMovePage,
  normalizeTitle,
  normalizeLabels,
  planRevision,
  MAX_ATTACHMENT_SIZE,
  classifyAttachment,
  buildAttachmentDir,
  splitTrash,
  collectTrashedPageIds,
  buildPurgeDate,
  extractImageDirs,
  extractPageIds,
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

  describe('trash', () => {
    const deletedAt = '2026-12-01T10:00:00.000Z';
    const spaces = [{ id: '10' }, { id: '20', deletedAt }];
    const tree = [
      { id: '1', spaceId: '10', parentId: null, deletedAt },
      { id: '2', spaceId: '10', parentId: '1' },
      { id: '3', spaceId: '10', parentId: '2', deletedAt },
      { id: '4', spaceId: '10', parentId: '3' },
      { id: '5', spaceId: '10', parentId: null },
      { id: '6', spaceId: '20', parentId: null },
      { id: '7', spaceId: '20', parentId: null, deletedAt },
    ];
    const ids = (items) => items.map(({ id }) => id);

    it('hides trashed pages with their descendants and the pages of trashed spaces', () => {
      const result = splitTrash(spaces, tree);

      expect(ids(result.spaces)).to.deep.equal(['10']);
      expect(ids(result.pages)).to.deep.equal(['5']);
    });

    it('lists what was trashed on its own, but not inside a trashed space', () => {
      const result = splitTrash(spaces, tree);

      expect(ids(result.trashedSpaces)).to.deep.equal(['20']);
      expect(ids(result.trashedPages)).to.deep.equal(['1', '3']);
    });

    it('survives a cycle in the tree', () => {
      const cycle = [
        { id: '1', spaceId: '10', parentId: '2' },
        { id: '2', spaceId: '10', parentId: '1' },
      ];

      expect(ids(splitTrash(spaces, cycle).pages)).to.deep.equal(['1', '2']);
    });

    it('collects the descendants, except those trashed on their own', () => {
      expect(collectTrashedPageIds(tree, '1').sort()).to.deep.equal(['1', '2']);
      expect(collectTrashedPageIds(tree, '3').sort()).to.deep.equal(['3', '4']);
    });

    it('keeps the trash for 30 days', () => {
      expect(buildPurgeDate(deletedAt).toISOString()).to.equal('2026-12-31T10:00:00.000Z');
    });

    it('finds the images of the guides in a text, once each', () => {
      const id = '0b0e7a52-1f4e-4c7e-9a43-0d6b8e6f1c11';
      const text = `![a](https://x/document-files/guide-${id}/original.png) ![b](/document-files/guide-${id}/original.png)`;

      expect(extractImageDirs([text, text])).to.deep.equal([`guide-${id}/`]);
    });

    it('ignores attachments, documents and crafted paths', () => {
      expect(
        extractImageDirs([
          '/document-files/guide-attachment-12/original.pdf',
          '/document-files/123/original.png',
          '/document-files/guide-../../avatars/original.png',
          null,
        ]),
      ).to.deep.equal([]);
    });
  });

  describe('extractPageIds', () => {
    it('finds relative and full addresses, once each', () => {
      const text = [
        'Vedi [uno](/guides/11) e [due](https://plan.local.it/guides/12).',
        '[tre](</guides/13>) [quattro](/guides/14 "titolo") [cinque](/planka/guides/15?x=1#y)',
        '- https://plan.local.it/guides/16.',
        '<https://plan.local.it/guides/17/> e ancora [uno](/guides/11)',
        '',
        '[nota]: /guides/18',
      ].join('\n');

      expect(extractPageIds(text)).to.deep.equal(['11', '12', '13', '14', '15', '16', '17', '18']);
    });

    it('ignores what is not a link to a page', () => {
      expect(
        extractPageIds(
          [
            'testo /guides/1 senza link',
            '[a](/guides/2abc) [b](/guides/3/altro) [c](/guides) [d](/myguides/4)',
            '[e](/cards/5) [f](/guides/99999999999999999999)',
          ].join('\n'),
        ),
      ).to.deep.equal([]);
      expect(extractPageIds(null)).to.deep.equal([]);
    });

    it('ignores the code', () => {
      const text = [
        '```md',
        '[a](/guides/1)',
        '~~~',
        '[b](/guides/2)',
        '```',
        '[c](/guides/3) `[d](/guides/4)` ``x ` [e](/guides/5)`` [f](/guides/6)',
        '',
        '~~~~',
        '~~~',
        '[g](/guides/7)',
        '~~~~',
        '[h](/guides/8)',
      ].join('\r\n');

      expect(extractPageIds(text)).to.deep.equal(['3', '6', '8']);
    });

    it('keeps the links after a lone backtick', () => {
      expect(extractPageIds('un ` solo [a](/guides/1)\n\naltro ` qui')).to.deep.equal(['1']);
      expect(extractPageIds('un \\` e [a](/guides/2) e \\`')).to.deep.equal(['2']);
    });

    it('reads a huge text quickly', () => {
      const texts = ['`a``b', '[a](/guides/', 'https://', '/guides/1', '```\n', '\\'].map((part) =>
        part.repeat(Math.ceil(1048576 / part.length)),
      );
      const start = process.cpuUsage();
      texts.forEach((text) => extractPageIds(text));

      expect(process.cpuUsage(start).user / 1000).to.be.below(5000);
    });
  });
});
