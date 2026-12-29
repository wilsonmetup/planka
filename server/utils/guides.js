// Pure rules of the shared documentation ("Guide"); see Obsidian: enviromentclaude-planka-guide.

const { isUtf8 } = require('buffer');

const { collectSubtreeIds } = require('./document-tree');

const MAX_TITLE_LENGTH = 255;
const MAX_LABELS = 20;
const MAX_LABEL_LENGTH = 50;
const MAX_ATTACHMENT_SIZE = 2 * 1024 * 1024;

const ATTACHMENT_NAME_REGEX = /\.(pdf|png|jpe?g)$/i;
const TEXT_NAME_REGEX = /\.txt$/i;

const ATTACHMENT_EXTENSION_BY_MIME_TYPE = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
};

const canMovePage = (pages, pageId, newParentId, spaceId) => {
  if (newParentId === null || newParentId === undefined) {
    return true;
  }

  const parent = pages.find(({ id }) => `${id}` === `${newParentId}`);

  if (!parent || `${parent.spaceId}` !== `${spaceId}`) {
    return false;
  }

  return !collectSubtreeIds(pages, pageId).includes(`${newParentId}`);
};

const normalizeTitle = (title) => {
  const result = `${title}`.trim().replace(/\s+/g, ' ');

  return result && result.length <= MAX_TITLE_LENGTH ? result : null;
};

const normalizeLabels = (labels) => {
  if (!Array.isArray(labels) || labels.some((label) => typeof label !== 'string')) {
    return null;
  }

  const result = [...new Set(labels.map((label) => label.trim().toLowerCase()).filter(Boolean))];

  if (result.length > MAX_LABELS || result.some((label) => label.length > MAX_LABEL_LENGTH)) {
    return null;
  }

  return result;
};

const planRevision = (page, { title = page.title, content = page.content }, baseVersion) => {
  if (title === page.title && content === page.content) {
    return null;
  }

  if (baseVersion !== page.version) {
    return 'conflict';
  }

  return { title, content, version: page.version + 1 };
};

const classifyAttachment = (detectedMimeType, fileName, content) => {
  const name = `${fileName || ''}`;

  if (TEXT_NAME_REGEX.test(name)) {
    return content.includes(0)
      ? null
      : {
          extension: 'txt',
          mimeType: `text/plain; charset=${isUtf8(content) ? 'utf-8' : 'windows-1252'}`,
        };
  }

  const extension = ATTACHMENT_EXTENSION_BY_MIME_TYPE[detectedMimeType];

  return extension && ATTACHMENT_NAME_REGEX.test(name)
    ? { extension, mimeType: detectedMimeType }
    : null;
};

const buildAttachmentDir = (id) => `guide-attachment-${id}/`;

module.exports = {
  MAX_ATTACHMENT_SIZE,
  canMovePage,
  normalizeTitle,
  normalizeLabels,
  planRevision,
  classifyAttachment,
  buildAttachmentDir,
};
