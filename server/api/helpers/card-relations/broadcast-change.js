module.exports = {
  inputs: {
    cardIds: {
      type: 'json',
      required: true,
    },
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const cards = await Card.qm.getByIds(inputs.cardIds);

    _.uniq(_.map(cards, 'boardId')).forEach((boardId) => {
      sails.sockets.broadcast(
        `board:${boardId}`,
        'cardRelationsChange',
        { cardIds: inputs.cardIds },
        inputs.request,
      );
    });
  },
};
