module.exports = {
  inputs: {
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const userIds = await sails.helpers.users.getAllActiveIds(Object.values(User.Roles));

    userIds.forEach((userId) => {
      sails.sockets.broadcast(`user:${userId}`, 'documentNodesChange', {}, inputs.request);
    });
  },
};
