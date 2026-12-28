const { idInput } = require('../../../utils/inputs');
const { getOtherCardId } = require('../../../utils/card-relations');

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

    const relations = await CardRelation.qm.getByCardId(card.id);

    return {
      items: await sails.helpers.guides.getVisibleCards(
        relations.map((relation) => getOtherCardId(relation, card.id)),
        currentUser,
      ),
    };
  },
};
