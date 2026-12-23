const { idInput } = require('../../../utils/inputs');

const Errors = {
  COMMENT_NOT_FOUND: {
    commentNotFound: 'Comment not found',
  },
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    commentNotFound: {
      responseType: 'notFound',
    },
    notEnoughRights: {
      responseType: 'forbidden',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const comment = await GitComment.qm.getOneById(inputs.id);

    if (!comment) {
      throw Errors.COMMENT_NOT_FOUND;
    }

    if (`${comment.userId}` !== `${currentUser.id}` && currentUser.role !== User.Roles.ADMIN) {
      throw Errors.NOT_ENOUGH_RIGHTS;
    }

    await GitComment.qm.deleteOne(comment.id);

    await sails.helpers.git.broadcastChange(comment.repositoryId, this.req);

    return {
      item: comment,
    };
  },
};
