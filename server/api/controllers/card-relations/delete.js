const { idInput } = require('../../../utils/inputs');
const { orderPair } = require('../../../utils/card-relations');

const Errors = {
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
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
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    await sails.helpers.cardRelations.checkEditor
      .with({ cardId: inputs.cardId, user: currentUser })
      .intercept('cardNotFound', () => Errors.CARD_NOT_FOUND)
      .intercept('notEnoughRights', () => Errors.NOT_ENOUGH_RIGHTS);

    const pair = orderPair(inputs.cardId, inputs.relatedCardId);
    const relation = pair && (await CardRelation.qm.deleteOne(pair));

    if (!relation) {
      throw Errors.CARD_NOT_FOUND;
    }

    await sails.helpers.cardRelations.broadcastChange(
      [inputs.cardId, inputs.relatedCardId],
      this.req,
    );

    return {
      item: { id: inputs.relatedCardId },
    };
  },
};
