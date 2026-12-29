const { buildAttachmentDir } = require('../../../utils/guides');

module.exports = {
  sync: true,

  inputs: {
    record: {
      type: 'ref',
      required: true,
    },
  },

  fn(inputs) {
    const { record } = inputs;
    const path = `${buildAttachmentDir(record.id)}original.${record.extension}`;

    return {
      ..._.pick(record, ['id', 'pageId', 'name', 'size']),
      url: `${sails.config.custom.baseUrl}/document-files/${path}`,
    };
  },
};
