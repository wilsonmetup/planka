// Link between a documentation page and a card.

module.exports = {
  attributes: {
    pageId: {
      type: 'string',
      required: true,
      columnName: 'page_id',
    },
    cardId: {
      type: 'string',
      required: true,
      columnName: 'card_id',
    },
  },

  tableName: 'guide_page_card',
};
