module.exports = {
  async fn() {
    const { spaces, pages } = await sails.helpers.guides.getTree();

    return {
      items: spaces,
      included: {
        pages,
      },
    };
  },
};
