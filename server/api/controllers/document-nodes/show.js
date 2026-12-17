const { idInput } = require('../../../utils/inputs');

const Errors = {
  DOCUMENT_NODE_NOT_FOUND: {
    documentNodeNotFound: 'Document node not found',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    documentNodeNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const node = await DocumentNode.qm.getOneById(inputs.id);

    if (!node) {
      throw Errors.DOCUMENT_NODE_NOT_FOUND;
    }

    return {
      item: sails.helpers.documentNodes.presentOne(node, true),
    };
  },
};
