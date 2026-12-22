// Images of the documentation share the sandboxed /document-files route, under their own "guide-" folders.

const { randomUUID } = require('crypto');
const { rimraf } = require('rimraf');
const { fileTypeFromFile } = require('file-type');

const { classifyUpload } = require('../../../utils/document-tree');

const Errors = {
  NO_FILE_WAS_UPLOADED: {
    noFileWasUploaded: 'No file was uploaded',
  },
  FILE_TYPE_NOT_ALLOWED: {
    fileTypeNotAllowed: 'Only images are allowed',
  },
};

module.exports = {
  exits: {
    noFileWasUploaded: {
      responseType: 'unprocessableEntity',
    },
    fileTypeNotAllowed: {
      responseType: 'unprocessableEntity',
    },
    uploadError: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs, exits) {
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

    try {
      const fileType = await fileTypeFromFile(file.fd);
      const upload = classifyUpload(fileType && fileType.mime, file.filename);

      if (!upload || upload.type !== 'image') {
        throw Errors.FILE_TYPE_NOT_ALLOWED;
      }

      const path = `guide-${randomUUID()}/original.${upload.extension}`;

      await sails.hooks['file-manager']
        .getInstance()
        .move(file.fd, `${sails.config.custom.documentFilesPathSegment}/${path}`, upload.mimeType);

      return exits.success({
        item: {
          url: `${sails.config.custom.baseUrl}/document-files/${path}`,
        },
      });
    } finally {
      await rimraf(file.fd);
    }
  },
};
