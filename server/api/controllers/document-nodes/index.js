module.exports = {
  async fn() {
    const nodes = await DocumentNode.qm.getAll();

    return {
      items: nodes.map((node) => sails.helpers.documentNodes.presentOne(node)),
    };
  },
};
