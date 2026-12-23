module.exports = {
  inputs: {
    repositoryId: {
      type: 'string',
      required: true,
    },
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const userIds = await sails.helpers.users.getAllActiveIds(Object.values(User.Roles));

    userIds.forEach((userId) => {
      sails.sockets.broadcast(
        `user:${userId}`,
        'gitChange',
        { repositoryId: inputs.repositoryId },
        inputs.request,
      );
    });
  },
};
