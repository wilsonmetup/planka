const { idInput } = require('../../../utils/inputs');
const { orderPair } = require('../../../utils/card-relations');

const Errors = {
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
  CARD_NOT_FOUND: {
    cardNotFound: 'Card not found',
  },
  SAME_CARD: {
    sameCard: 'Card cannot be related to itself',
  },
  CARD_ALREADY_RELATED: {
    cardAlreadyRelated: 'Card already related',
  },
};

module.exports = {
  inputs: {
    cardId: {
      ...idInput,
      required: true,
    },
    relatedCardId: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    notEnoughRights: {
      responseType: 'forbidden',
    },
    cardNotFound: {
      responseType: 'notFound',
    },
    sameCard: {
      responseType: 'unprocessableEntity',
    },
    cardAlreadyRelated: {
      responseType: 'conflict',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    await sails.helpers.cardRelations.checkEditor
      .with({ cardId: inputs.cardId, user: currentUser })
      .intercept('cardNotFound', () => Errors.CARD_NOT_FOUND)
      .intercept('notEnoughRights', () => Errors.NOT_ENOUGH_RIGHTS);

    const pair = orderPair(inputs.cardId, inputs.relatedCardId);

    if (!pair) {
      throw Errors.SAME_CARD;
    }

    const [relatedCard] = await sails.helpers.guides.getVisibleCards(
      [inputs.relatedCardId],
      currentUser,
    );

    if (!relatedCard) {
      throw Errors.CARD_NOT_FOUND;
    }

    try {
      await CardRelation.qm.createOne(pair);
    } catch (error) {
      if (error.code === 'E_UNIQUE') {
        throw Errors.CARD_ALREADY_RELATED;
      }

      throw error;
    }

    await sails.helpers.cardRelations.broadcastChange(
      [inputs.cardId, inputs.relatedCardId],
      this.req,
    );

    return {
      item: relatedCard,
    };
  },
};
