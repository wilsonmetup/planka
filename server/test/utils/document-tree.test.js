const { expect } = require('chai');

const {
  collectSubtreeIds,
  canMoveNode,
  normalizeNodeName,
  hasSiblingNamed,
  classifyUpload,
} = require('../../utils/document-tree');

const NODES = [
  { id: '1', parentId: null, type: 'folder', name: 'root-a' },
  { id: '2', parentId: '1', type: 'folder', name: 'child' },
  { id: '3', parentId: '2', type: 'markdown', name: 'note.md' },
  { id: '4', parentId: '1', type: 'image', name: 'pic.png' },
  { id: '5', parentId: null, type: 'folder', name: 'root-b' },
  { id: '6', parentId: null, type: 'markdown', name: 'top.md' },
];

describe('document tree', () => {
  describe('collectSubtreeIds', () => {
    it('returns the node and every descendant', () => {
      expect(collectSubtreeIds(NODES, '1').sort()).to.deep.equal(['1', '2', '3', '4']);
    });

    it('returns only the node for a leaf', () => {
      expect(collectSubtreeIds(NODES, '3')).to.deep.equal(['3']);
    });

    it('does not loop forever on a corrupted cycle', () => {
      const cyclic = [
        { id: 'a', parentId: 'b', type: 'folder' },
        { id: 'b', parentId: 'a', type: 'folder' },
      ];

      expect(collectSubtreeIds(cyclic, 'a').sort()).to.deep.equal(['a', 'b']);
    });
  });

  describe('canMoveNode', () => {
    it('allows moving to the root', () => {
      expect(canMoveNode(NODES, '2', null)).to.equal(true);
    });

    it('allows moving into another folder', () => {
      expect(canMoveNode(NODES, '2', '5')).to.equal(true);
    });

    it('refuses moving a folder into itself', () => {
      expect(canMoveNode(NODES, '2', '2')).to.equal(false);
    });

    it('refuses moving a folder into its own descendant', () => {
      expect(canMoveNode(NODES, '1', '2')).to.equal(false);
    });

    it('refuses a parent that is not a folder', () => {
      expect(canMoveNode(NODES, '6', '3')).to.equal(false);
    });

    it('refuses a parent that does not exist', () => {
      expect(canMoveNode(NODES, '6', '999')).to.equal(false);
    });
  });

  describe('normalizeNodeName', () => {
    it('trims folder names', () => {
      expect(normalizeNodeName('  Specifiche  ', 'folder')).to.equal('Specifiche');
    });

    it('adds the .md extension to markdown files', () => {
      expect(normalizeNodeName('readme', 'markdown')).to.equal('readme.md');
    });

    it('keeps an existing .md extension, whatever the case', () => {
      expect(normalizeNodeName('README.MD', 'markdown')).to.equal('README.MD');
    });

    it('rejects empty names', () => {
      expect(normalizeNodeName('   ', 'folder')).to.equal(null);
    });

    it('rejects path separators and dot names', () => {
      expect(normalizeNodeName('a/b', 'folder')).to.equal(null);
      expect(normalizeNodeName('a\\b', 'folder')).to.equal(null);
      expect(normalizeNodeName('..', 'folder')).to.equal(null);
      expect(normalizeNodeName('.', 'folder')).to.equal(null);
    });

    it('rejects names longer than 255 characters', () => {
      expect(normalizeNodeName('x'.repeat(256), 'folder')).to.equal(null);
    });
  });

  describe('hasSiblingNamed', () => {
    it('finds a sibling with the same name, ignoring case', () => {
      expect(hasSiblingNamed(NODES, '1', 'CHILD')).to.equal(true);
    });

    it('does not match nodes under another parent', () => {
      expect(hasSiblingNamed(NODES, '5', 'child')).to.equal(false);
    });

    it('matches at the root level', () => {
      expect(hasSiblingNamed(NODES, null, 'top.md')).to.equal(true);
    });

    it('ignores the node being renamed', () => {
      expect(hasSiblingNamed(NODES, '1', 'child', '2')).to.equal(false);
    });
  });

  describe('classifyUpload', () => {
    it('accepts raster images with their extension', () => {
      expect(classifyUpload('image/png')).to.deep.equal({ type: 'image', extension: 'png' });
      expect(classifyUpload('image/jpeg')).to.deep.equal({ type: 'image', extension: 'jpg' });
      expect(classifyUpload('image/webp')).to.deep.equal({ type: 'image', extension: 'webp' });
    });

    it('accepts pdf documents', () => {
      expect(classifyUpload('application/pdf')).to.deep.equal({ type: 'pdf', extension: 'pdf' });
    });

    it('refuses svg, html and unknown types', () => {
      expect(classifyUpload('image/svg+xml')).to.equal(null);
      expect(classifyUpload('text/html')).to.equal(null);
      expect(classifyUpload(undefined)).to.equal(null);
    });
  });
});
