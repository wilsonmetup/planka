const { idInput } = require('../../../utils/inputs');
const { canMoveNode, normalizeNodeName, hasSiblingNamed } = require('../../../utils/document-tree');

const Errors = {
  INVALID_NAME: {
    invalidName: 'Invalid name',
  },
  PARENT_NOT_FOUND: {
    parentNotFound: 'Parent folder not found',
  },
  NAME_ALREADY_IN_USE: {
    nameAlreadyInUse: 'Name already in use',
  },
};

module.exports = {
  inputs: {
    type: {
      type: 'string',
      isIn: [DocumentNode.Types.FOLDER, DocumentNode.Types.MARKDOWN],
      required: true,
    },
    name: {
      type: 'string',
      maxLength: 1024,
      required: true,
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
    invalidName: {
      responseType: 'unprocessableEntity',
    },
    parentNotFound: {
      responseType: 'notFound',
    },
    nameAlreadyInUse: {
      responseType: 'conflict',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const parentId = inputs.parentId || null;

    const name = normalizeNodeName(inputs.name, inputs.type);

    if (!name) {
      throw Errors.INVALID_NAME;
    }

    const nodes = await DocumentNode.qm.getAll();

    if (!canMoveNode(nodes, null, parentId)) {
      throw Errors.PARENT_NOT_FOUND;
    }

    if (hasSiblingNamed(nodes, parentId, name)) {
      throw Errors.NAME_ALREADY_IN_USE;
    }

    const node = await DocumentNode.qm.createOne({
      name,
      parentId,
      type: inputs.type,
      content: inputs.type === DocumentNode.Types.MARKDOWN ? inputs.content || '' : null,
      createdByUserId: currentUser.id,
    });

    await sails.helpers.documentNodes.broadcastChange(this.req);

    return {
      item: sails.helpers.documentNodes.presentOne(node, true),
    };
  },
};
