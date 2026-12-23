module.exports = {
  async fn() {
    return {
      items: await GitRepository.qm.getAll(),
    };
  },
};
