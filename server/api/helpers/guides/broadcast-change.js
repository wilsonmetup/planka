module.exports = {
  inputs: {
    pageId: {
      type: 'string',
      allowNull: true,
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
        'guidesChange',
        { pageId: inputs.pageId },
        inputs.request,
      );
    });
  },
};
