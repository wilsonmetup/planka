const { rimraf } = require('rimraf');
const { fileTypeFromFile } = require('file-type');

const { idInput } = require('../../../utils/inputs');
const {
  canMoveNode,
  normalizeNodeName,
  hasSiblingNamed,
  classifyUpload,
} = require('../../../utils/document-tree');

const Errors = {
  PARENT_NOT_FOUND: {
    parentNotFound: 'Parent folder not found',
  },
  NO_FILE_WAS_UPLOADED: {
    noFileWasUploaded: 'No file was uploaded',
  },
  FILE_TYPE_NOT_ALLOWED: {
    fileTypeNotAllowed: 'Only images, PDF and HTML files are allowed',
  },
  INVALID_NAME: {
    invalidName: 'Invalid name',
  },
  UPLOAD_FAILED: {
    uploadFailed: 'Upload failed',
  },
};

const buildFreeName = (nodes, parentId, name) => {
  const dotIndex = name.lastIndexOf('.');
  const base = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  const extension = dotIndex > 0 ? name.slice(dotIndex) : '';

  let candidate = name;
  for (let index = 2; hasSiblingNamed(nodes, parentId, candidate); index += 1) {
    candidate = `${base} (${index})${extension}`;
  }

  return candidate;
};

module.exports = {
  inputs: {
    parentId: {
      ...idInput,
      allowNull: true,
    },
  },

  exits: {
    parentNotFound: {
      responseType: 'notFound',
    },
    noFileWasUploaded: {
      responseType: 'unprocessableEntity',
    },
    fileTypeNotAllowed: {
      responseType: 'unprocessableEntity',
    },
    invalidName: {
      responseType: 'unprocessableEntity',
    },
    uploadError: {
      responseType: 'unprocessableEntity',
    },
    uploadFailed: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs, exits) {
    const { currentUser } = this.req;
    const parentId = inputs.parentId || null;

    const nodes = await DocumentNode.qm.getAll();

    if (!canMoveNode(nodes, null, parentId)) {
      throw Errors.PARENT_NOT_FOUND;
    }

    let files;
    try {
      files = await sails.helpers.utils.receiveFile(this.req.file('file'));
    } catch (error) {
      return exits.uploadError(error.message);
    }

    if (files.length === 0) {
      throw Errors.NO_FILE_WAS_UPLOADED;
    }

    const file = _.last(files);
    const fileType = await fileTypeFromFile(file.fd);
    const upload = classifyUpload(fileType && fileType.mime, file.filename);

    if (!upload) {
      await rimraf(file.fd);
      throw Errors.FILE_TYPE_NOT_ALLOWED;
    }

    const { type, extension, mimeType } = upload;
    const normalizedName = normalizeNodeName(file.filename || `file.${extension}`, type);

    if (!normalizedName) {
      await rimraf(file.fd);
      throw Errors.INVALID_NAME;
    }

    const node = await DocumentNode.qm.createOne({
      parentId,
      type,
      extension,
      name: buildFreeName(nodes, parentId, normalizedName),
      mimeType,
      size: `${file.size}`,
      createdByUserId: currentUser.id,
    });

    const fileManager = sails.hooks['file-manager'].getInstance();

    try {
      await fileManager.move(
        file.fd,
        `${sails.config.custom.documentFilesPathSegment}/${node.id}/original.${extension}`,
        mimeType,
      );
    } catch (error) {
      sails.log.warn(error.stack);

      await rimraf(file.fd);
      await DocumentNode.qm.deleteByIds([node.id]);

      throw Errors.UPLOAD_FAILED;
    }

    await rimraf(file.fd);
    await sails.helpers.documentNodes.broadcastChange(this.req);

    return exits.success({
      item: sails.helpers.documentNodes.presentOne(node),
    });
  },
};
