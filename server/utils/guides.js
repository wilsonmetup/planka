// Pure rules of the shared documentation ("Guide"); see Obsidian: enviromentclaude-planka-guide.

const { collectSubtreeIds } = require('./document-tree');

const MAX_TITLE_LENGTH = 255;
const MAX_LABELS = 20;
const MAX_LABEL_LENGTH = 50;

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

module.exports = {
  canMovePage,
  normalizeTitle,
  normalizeLabels,
  planRevision,
};
