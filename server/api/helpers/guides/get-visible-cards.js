// Pages are visible to everyone, cards are not: only those the user could open by themselves are returned.

module.exports = {
  inputs: {
    cardIds: {
      type: 'json',
      required: true,
    },
    user: {
      type: 'ref',
      required: true,
    },
  },

  async fn({ cardIds, user }) {
    const items = await Promise.all(
      cardIds.map(async (cardId) => {
        let path;
        try {
          path = await sails.helpers.cards.getPathToProjectById(cardId);
        } catch (error) {
          if (error.code === 'pathNotFound') {
            return null;
          }

          throw error;
        }

        const { card, list, board, project } = path;

        const isAllowed =
          (user.role === User.Roles.ADMIN && !project.ownerProjectManagerId) ||
          (await sails.helpers.users.isProjectManager(user.id, project.id)) ||
          !!(await BoardMembership.qm.getOneByBoardIdAndUserId(board.id, user.id));

        return isAllowed
          ? {
              id: card.id,
              name: card.name,
              boardName: board.name,
              listName: list.name,
              listType: list.type,
            }
          : null;
      }),
    );

    return items.filter(Boolean);
  },
};
