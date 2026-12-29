const { idInput } = require('../../../utils/inputs');

const Errors = {
  CARD_NOT_FOUND: {
    cardNotFound: 'Card not found',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    cardId: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    cardNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    if (!(await sails.helpers.guides.getLivePage(inputs.id))) {
      throw Errors.CARD_NOT_FOUND;
    }

    const pageCard = await GuidePageCard.qm.deleteOne({
      pageId: inputs.id,
      cardId: inputs.cardId,
    });

    if (!pageCard) {
      throw Errors.CARD_NOT_FOUND;
    }

    await sails.helpers.guides.broadcastChange(inputs.id, this.req);

    return {
      item: pageCard,
    };
  },
};
