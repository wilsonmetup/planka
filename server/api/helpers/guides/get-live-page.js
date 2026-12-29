// A page with its text, or null when it does not exist or is in the trash.

module.exports = {
  inputs: {
    id: {
      type: 'string',
      required: true,
    },
  },

  async fn(inputs) {
    const { pages } = await sails.helpers.guides.getTree();

    return pages.some(({ id }) => id === inputs.id)
      ? (await GuidePage.qm.getOneById(inputs.id)) || null
      : null;
  },
};
