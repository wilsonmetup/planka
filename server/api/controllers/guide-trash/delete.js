const { idInput } = require('../../../utils/inputs');

const Errors = {
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
  ITEM_NOT_FOUND: {
    itemNotFound: 'Item not found',
  },
};

module.exports = {
  inputs: {
    type: {
      type: 'string',
      isIn: ['page', 'space'],
      required: true,
    },
    id: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    notEnoughRights: {
      responseType: 'forbidden',
    },
    itemNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    if (currentUser.role !== User.Roles.ADMIN) {
      throw Errors.NOT_ENOUGH_RIGHTS;
    }

    const { trashedSpaces, trashedPages } = await sails.helpers.guides.getTree();

    const item = (inputs.type === 'space' ? trashedSpaces : trashedPages).find(
      ({ id }) => id === inputs.id,
    );

    if (!item) {
      throw Errors.ITEM_NOT_FOUND;
    }

    await sails.helpers.guides.purgeTrashItem(inputs.type, item.id);
    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: { id: item.id, type: inputs.type },
    };
  },
};
