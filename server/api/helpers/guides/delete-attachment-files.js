const { buildAttachmentDir } = require('../../../utils/guides');

module.exports = {
  inputs: {
    ids: {
      type: 'json',
      required: true,
    },
  },

  async fn({ ids }) {
    const fileManager = sails.hooks['file-manager'].getInstance();

    await Promise.all(
      ids.map((id) =>
        fileManager
          .deleteDir(`${sails.config.custom.documentFilesPathSegment}/${buildAttachmentDir(id)}`)
          .catch((error) => sails.log.warn(error.stack)),
      ),
    );
  },
};
