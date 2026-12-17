// Pure rules of the shared document tree (folders, markdown, images, PDF, sandboxed HTML); see Obsidian: enviromentclaude-planka-documenti.

const MAX_NAME_LENGTH = 255;
const MARKDOWN_EXTENSION_REGEX = /\.md$/i;

const collectSubtreeIds = (nodes, rootId) => {
  const childrenByParentId = nodes.reduce((result, node) => {
    const key = node.parentId === null || node.parentId === undefined ? '' : `${node.parentId}`;
    (result[key] = result[key] || []).push(`${node.id}`);
    return result;
  }, {});

  const visited = new Set();
  const stack = [`${rootId}`];

  while (stack.length > 0) {
    const id = stack.pop();

    if (!visited.has(id)) {
      visited.add(id);
      stack.push(...(childrenByParentId[id] || []));
    }
  }

  return [...visited];
};

const canMoveNode = (nodes, nodeId, newParentId) => {
  if (newParentId === null || newParentId === undefined) {
    return true;
  }

  const parent = nodes.find((node) => `${node.id}` === `${newParentId}`);

  if (!parent || parent.type !== 'folder') {
    return false;
  }

  return !collectSubtreeIds(nodes, nodeId).includes(`${newParentId}`);
};

const normalizeNodeName = (name, type) => {
  let result = `${name}`.trim();

  if (!result || result === '.' || result === '..' || /[/\\]/.test(result)) {
    return null;
  }

  if (type === 'markdown' && !MARKDOWN_EXTENSION_REGEX.test(result)) {
    result = `${result}.md`;
  }

  return result.length > MAX_NAME_LENGTH ? null : result;
};

const hasSiblingNamed = (nodes, parentId, name, excludedId = null) => {
  const parentKey = parentId === null || parentId === undefined ? null : `${parentId}`;
  const lowerName = name.toLowerCase();

  return nodes.some((node) => {
    const nodeParentKey =
      node.parentId === null || node.parentId === undefined ? null : `${node.parentId}`;

    return (
      nodeParentKey === parentKey &&
      `${node.id}` !== `${excludedId}` &&
      node.name.toLowerCase() === lowerName
    );
  });
};

const UPLOAD_BY_MIME_TYPE = {
  'image/png': { type: 'image', extension: 'png' },
  'image/jpeg': { type: 'image', extension: 'jpg' },
  'image/gif': { type: 'image', extension: 'gif' },
  'image/webp': { type: 'image', extension: 'webp' },
  'image/avif': { type: 'image', extension: 'avif' },
  'application/pdf': { type: 'pdf', extension: 'pdf' },
};

const HTML_FILE_NAME_REGEX = /\.html?$/i;
const HTML_UPLOAD = { type: 'html', extension: 'html', mimeType: 'text/html' };

const classifyUpload = (detectedMimeType, fileName) => {
  if (Object.prototype.hasOwnProperty.call(UPLOAD_BY_MIME_TYPE, detectedMimeType)) {
    return { ...UPLOAD_BY_MIME_TYPE[detectedMimeType], mimeType: detectedMimeType };
  }

  if (!detectedMimeType && HTML_FILE_NAME_REGEX.test(`${fileName || ''}`)) {
    return { ...HTML_UPLOAD };
  }

  return null;
};

const SANDBOX_POLICY = 'sandbox allow-scripts allow-forms allow-modals allow-popups';

const documentFileSecurityHeaders = (filePathSegment) => ({
  'X-Content-Type-Options': 'nosniff',
  ...(/\.pdf$/i.test(filePathSegment) ? {} : { 'Content-Security-Policy': SANDBOX_POLICY }),
});

module.exports = {
  collectSubtreeIds,
  canMoveNode,
  normalizeNodeName,
  hasSiblingNamed,
  classifyUpload,
  documentFileSecurityHeaders,
};
