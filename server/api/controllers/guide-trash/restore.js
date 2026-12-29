const { idInput } = require('../../../utils/inputs');

const Errors = {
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
    itemNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { pages, trashedSpaces, trashedPages } = await sails.helpers.guides.getTree();

    const item = (inputs.type === 'space' ? trashedSpaces : trashedPages).find(
      ({ id }) => id === inputs.id,
    );

    if (!item) {
      throw Errors.ITEM_NOT_FOUND;
    }

    const values = { deletedAt: null, deletedByUserId: null };

    if (inputs.type === 'space') {
      await GuideSpace.qm.updateOne(item.id, values);
    } else {
      const hasParent = pages.some(({ id }) => id === item.parentId);

      await GuidePage.qm.updateOne(item.id, {
        ...values,
        parentId: hasParent ? item.parentId : null,
      });
    }

    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: { id: item.id, type: inputs.type },
    };
  },
};
