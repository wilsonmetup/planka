module.exports = {
  sync: true,

  inputs: {
    record: {
      type: 'ref',
      required: true,
    },
    withContent: {
      type: 'boolean',
      defaultsTo: false,
    },
  },

  fn(inputs) {
    const { record } = inputs;
    const { content, ...rest } = record;

    const item = {
      ...rest,
      url:
        record.type === DocumentNode.Types.IMAGE || record.type === DocumentNode.Types.PDF
          ? `${sails.config.custom.baseUrl}/document-files/${record.id}/original.${record.extension}`
          : null,
    };

    if (inputs.withContent) {
      item.content = content || '';
    }

    return item;
  },
};
