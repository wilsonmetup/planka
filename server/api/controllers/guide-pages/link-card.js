const { idInput } = require('../../../utils/inputs');

const Errors = {
  PAGE_NOT_FOUND: {
    pageNotFound: 'Page not found',
  },
  CARD_NOT_FOUND: {
    cardNotFound: 'Card not found',
  },
  CARD_ALREADY_LINKED: {
    cardAlreadyLinked: 'Card already linked',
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
    pageNotFound: {
      responseType: 'notFound',
    },
    cardNotFound: {
      responseType: 'notFound',
    },
    cardAlreadyLinked: {
      responseType: 'conflict',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const page = await sails.helpers.guides.getLivePage(inputs.id);

    if (!page) {
      throw Errors.PAGE_NOT_FOUND;
    }

    const [card] = await sails.helpers.guides.getVisibleCards([inputs.cardId], currentUser);

    if (!card) {
      throw Errors.CARD_NOT_FOUND;
    }

    try {
      await GuidePageCard.qm.createOne({
        pageId: page.id,
        cardId: card.id,
      });
    } catch (error) {
      if (error.code === 'E_UNIQUE') {
        throw Errors.CARD_ALREADY_LINKED;
      }

      throw error;
    }

    await sails.helpers.guides.broadcastChange(page.id, this.req);

    return {
      item: card,
    };
  },
};
