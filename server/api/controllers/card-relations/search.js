const { idInput } = require('../../../utils/inputs');
const { parseSearch } = require('../../../utils/card-relations');

const Errors = {
  CARD_NOT_FOUND: {
    cardNotFound: 'Card not found',
  },
};

module.exports = {
  inputs: {
    cardId: {
      ...idInput,
      required: true,
    },
    search: {
      type: 'string',
      required: true,
      maxLength: 1024,
    },
  },

  exits: {
    cardNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const [card] = await sails.helpers.guides.getVisibleCards([inputs.cardId], currentUser);

    if (!card) {
      throw Errors.CARD_NOT_FOUND;
    }

    const cardIds = await CardRelation.qm.searchCandidateIds(
      card.id,
      parseSearch(inputs.search),
      currentUser,
    );

    return {
      items: await sails.helpers.guides.getVisibleCards(cardIds, currentUser),
    };
  },
};
