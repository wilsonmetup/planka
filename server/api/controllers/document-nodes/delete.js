const { idInput } = require('../../../utils/inputs');
const { collectSubtreeIds } = require('../../../utils/document-tree');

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
    const nodes = await DocumentNode.qm.getAll();
    const node = nodes.find(({ id }) => `${id}` === `${inputs.id}`);

    if (!node) {
      throw Errors.DOCUMENT_NODE_NOT_FOUND;
    }

    const deletedNodes = await DocumentNode.qm.deleteByIds(collectSubtreeIds(nodes, node.id));

    const fileManager = sails.hooks['file-manager'].getInstance();

    await Promise.all(
      deletedNodes
        .filter(({ type }) => type === DocumentNode.Types.IMAGE || type === DocumentNode.Types.PDF)
        .map(({ id }) =>
          fileManager
            .deleteDir(`${sails.config.custom.documentFilesPathSegment}/${id}`)
            .catch((error) => sails.log.warn(error.stack)),
        ),
    );

    await sails.helpers.documentNodes.broadcastChange(this.req);

    return {
      item: sails.helpers.documentNodes.presentOne(node),
    };
  },
};
