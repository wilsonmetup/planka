module.exports = {
  async fn() {
    const spaces = await GuideSpace.qm.getAll();
    const pages = await GuidePage.qm.getAll();

    return {
      items: spaces,
      included: {
        pages: pages.map((page) => _.omit(page, 'content')),
      },
    };
  },
};
