module.exports = {
  inputs: {
    cardId: {
      type: 'string',
      required: true,
    },
    user: {
      type: 'ref',
      required: true,
    },
  },

  exits: {
    cardNotFound: {},
    notEnoughRights: {},
  },

  async fn({ cardId, user }) {
    const { board } = await sails.helpers.cards
      .getPathToProjectById(cardId)
      .intercept('pathNotFound', () => 'cardNotFound');

    const boardMembership = await BoardMembership.qm.getOneByBoardIdAndUserId(board.id, user.id);

    if (!boardMembership) {
      throw 'cardNotFound'; // Forbidden
    }

    if (boardMembership.role !== BoardMembership.Roles.EDITOR) {
      throw 'notEnoughRights';
    }
  },
};
