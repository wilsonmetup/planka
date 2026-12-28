// Link between two related cards.

module.exports = {
  attributes: {
    firstCardId: {
      type: 'string',
      required: true,
      columnName: 'first_card_id',
    },
    secondCardId: {
      type: 'string',
      required: true,
      columnName: 'second_card_id',
    },
  },

  tableName: 'card_relation',
};
