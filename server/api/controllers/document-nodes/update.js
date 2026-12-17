const { idInput } = require('../../../utils/inputs');
const { canMoveNode, normalizeNodeName, hasSiblingNamed } = require('../../../utils/document-tree');

const Errors = {
  DOCUMENT_NODE_NOT_FOUND: {
    documentNodeNotFound: 'Document node not found',
  },
  INVALID_NAME: {
    invalidName: 'Invalid name',
  },
  INVALID_PARENT: {
    invalidParent: 'Invalid parent folder',
  },
  NAME_ALREADY_IN_USE: {
    nameAlreadyInUse: 'Name already in use',
  },
  NOT_MARKDOWN: {
    notMarkdown: 'Only markdown files have content',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    name: {
      type: 'string',
      maxLength: 1024,
    },
    parentId: {
      ...idInput,
      allowNull: true,
    },
    content: {
      type: 'string',
      maxLength: 1048576,
    },
  },

  exits: {
    documentNodeNotFound: {
      responseType: 'notFound',
    },
    invalidName: {
      responseType: 'unprocessableEntity',
    },
    invalidParent: {
      responseType: 'unprocessableEntity',
    },
    nameAlreadyInUse: {
      responseType: 'conflict',
    },
    notMarkdown: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const nodes = await DocumentNode.qm.getAll();
    const node = nodes.find(({ id }) => `${id}` === `${inputs.id}`);

    if (!node) {
      throw Errors.DOCUMENT_NODE_NOT_FOUND;
    }

    const values = {};

    if (!_.isUndefined(inputs.parentId)) {
      if (!canMoveNode(nodes, node.id, inputs.parentId)) {
        throw Errors.INVALID_PARENT;
      }

      values.parentId = inputs.parentId;
    }

    if (!_.isUndefined(inputs.name)) {
      values.name = normalizeNodeName(inputs.name, node.type);

      if (!values.name) {
        throw Errors.INVALID_NAME;
      }
    }

    if (!_.isUndefined(inputs.content)) {
      if (node.type !== DocumentNode.Types.MARKDOWN) {
        throw Errors.NOT_MARKDOWN;
      }

      values.content = inputs.content;
    }

    const nextParentId = _.isUndefined(values.parentId) ? node.parentId : values.parentId;
    const nextName = values.name || node.name;

    if (hasSiblingNamed(nodes, nextParentId, nextName, node.id)) {
      throw Errors.NAME_ALREADY_IN_USE;
    }

    const updatedNode = await DocumentNode.qm.updateOne(node.id, values);

    await sails.helpers.documentNodes.broadcastChange(this.req);

    return {
      item: sails.helpers.documentNodes.presentOne(updatedNode, true),
    };
  },
};
