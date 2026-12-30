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

const TRASH_DAYS = 30;
const IMAGE_DIR_REGEX = /\/document-files\/(guide-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/)/g;

const splitTrash = (spaces, pages) => {
  const liveSpaceIds = new Set(spaces.filter(({ deletedAt }) => !deletedAt).map(({ id }) => id));
  const pageById = new Map(pages.map((page) => [page.id, page]));

  const isLive = (page) => {
    const visited = new Set();

    for (let item = page; item && !visited.has(item.id); item = pageById.get(item.parentId)) {
      if (item.deletedAt) {
        return false;
      }

      visited.add(item.id);
    }

    return true;
  };

  const reachablePages = pages.filter(({ spaceId }) => liveSpaceIds.has(spaceId));

  return {
    spaces: spaces.filter(({ deletedAt }) => !deletedAt),
    pages: reachablePages.filter(isLive),
    trashedSpaces: spaces.filter(({ deletedAt }) => deletedAt),
    trashedPages: reachablePages.filter(({ deletedAt }) => deletedAt),
  };
};

const collectTrashedPageIds = (pages, pageId) =>
  collectSubtreeIds(
    pages.filter(({ id, deletedAt }) => id === pageId || !deletedAt),
    pageId,
  );

const buildPurgeDate = (deletedAt) =>
  new Date(new Date(deletedAt).getTime() + TRASH_DAYS * 24 * 60 * 60 * 1000);

const extractImageDirs = (texts) => [
  ...new Set(
    texts.flatMap((text) => [...`${text || ''}`.matchAll(IMAGE_DIR_REGEX)].map(([, dir]) => dir)),
  ),
];

const removeFencedCode = (text) => {
  let fence = null;

  return text
    .split(/\r?\n/)
    .filter((line) => {
      const [, marker, info] = line.match(/^[\s>]*(?:[-*+]\s+)?(`{3,}|~{3,})(.*)$/) || [];

      if (fence) {
        if (marker && marker.startsWith(fence) && !info.trim()) {
          fence = null;
        }

        return false;
      }

      if (marker && !(marker[0] === '`' && info.includes('`'))) {
        fence = marker;
        return false;
      }

      return true;
    })
    .join('\n');
};

const removeInlineCode = (paragraph) => {
  const runs = [...paragraph.matchAll(/`+/g)];
  const closingIndexes = [];
  const lastIndexByLength = {};

  for (let index = runs.length - 1; index >= 0; index -= 1) {
    const { length } = runs[index][0];

    closingIndexes[index] = lastIndexByLength[length];
    lastIndexByLength[length] = index;
  }

  const parts = [];
  let position = 0;

  for (let index = 0; index < runs.length; index += 1) {
    const closingIndex = closingIndexes[index];

    if (closingIndex && paragraph[runs[index].index - 1] !== '\\') {
      parts.push(paragraph.slice(position, runs[index].index));
      position = runs[closingIndex].index + runs[closingIndex][0].length;
      index = closingIndex;
    }
  }

  return [...parts, paragraph.slice(position)].join(' ');
};

const PAGE_PATH_REGEX = /\/guides\/(\d{1,19})(?![\w-]|\/[\w-])/g;
const LINK_START_REGEX =
  /(?:(?:\]\(\s*<?|^ {0,3}\[[^\]\n]+\]:\s*<?)(?:https?:\/\/[^\s<>()]+|\/[^\s<>()]+)?|https?:\/\/[^\s<>()]+)$/m;
const LINK_START_LENGTH = 300;

const extractPageIds = (content) => {
  const ids = removeFencedCode(content || '')
    .split(/\n[ \t]*\n/)
    .map(removeInlineCode)
    .flatMap((text) =>
      [...text.matchAll(PAGE_PATH_REGEX)]
        .filter(({ index }) =>
          LINK_START_REGEX.test(text.slice(Math.max(0, index - LINK_START_LENGTH), index)),
        )
        .map(([, id]) => id),
    );

  return [...new Set(ids)];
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
  splitTrash,
  collectTrashedPageIds,
  buildPurgeDate,
  extractImageDirs,
  extractPageIds,
};
