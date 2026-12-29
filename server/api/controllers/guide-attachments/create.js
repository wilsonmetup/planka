// Attachments share the sandboxed /document-files route, under their own "guide-attachment-" folders.

const fs = require('fs');
const { rimraf } = require('rimraf');
const { fileTypeFromBuffer } = require('file-type');

const { idInput } = require('../../../utils/inputs');
const { normalizeNodeName } = require('../../../utils/document-tree');
const {
  MAX_ATTACHMENT_SIZE,
  buildAttachmentDir,
  classifyAttachment,
} = require('../../../utils/guides');

const Errors = {
  PAGE_NOT_FOUND: {
    pageNotFound: 'Page not found',
  },
  NO_FILE_WAS_UPLOADED: {
    noFileWasUploaded: 'No file was uploaded',
  },
  FILE_TOO_LARGE: {
    fileTooLarge: 'File is too large',
  },
  FILE_TYPE_NOT_ALLOWED: {
    fileTypeNotAllowed: 'Only PDF, TXT, PNG and JPG files are allowed',
  },
  INVALID_NAME: {
    invalidName: 'Invalid file name',
  },
  UPLOAD_FAILED: {
    uploadFailed: 'Upload failed',
  },
};

module.exports = {
  inputs: {
    pageId: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    pageNotFound: {
      responseType: 'notFound',
    },
    noFileWasUploaded: {
      responseType: 'unprocessableEntity',
    },
    fileTooLarge: {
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
    const page = await sails.helpers.guides.getLivePage(inputs.pageId);

    if (!page) {
      throw Errors.PAGE_NOT_FOUND;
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

    try {
      const file = _.last(files);

      if (file.size > MAX_ATTACHMENT_SIZE) {
        throw Errors.FILE_TOO_LARGE;
      }

      const content = await fs.promises.readFile(file.fd);
      const fileType = await fileTypeFromBuffer(content);
      const upload = classifyAttachment(fileType && fileType.mime, file.filename, content);

      if (!upload) {
        throw Errors.FILE_TYPE_NOT_ALLOWED;
      }

      const name = normalizeNodeName(file.filename);

      if (!name) {
        throw Errors.INVALID_NAME;
      }

      const attachment = await GuideAttachment.qm.createOne({
        name,
        extension: upload.extension,
        size: content.length,
        pageId: page.id,
        userId: currentUser.id,
      });

      const dir = `${sails.config.custom.documentFilesPathSegment}/${buildAttachmentDir(attachment.id)}`;

      try {
        await sails.hooks['file-manager']
          .getInstance()
          .move(file.fd, `${dir}original.${upload.extension}`, upload.mimeType);
      } catch (error) {
        sails.log.warn(error.stack);
        await GuideAttachment.qm.deleteOne(attachment.id);

        throw Errors.UPLOAD_FAILED;
      }

      await sails.helpers.guides.broadcastChange(page.id, this.req);

      return exits.success({
        item: sails.helpers.guides.presentAttachment(attachment),
      });
    } finally {
      await Promise.all(files.map(({ fd }) => rimraf(fd)));
    }
  },
};
