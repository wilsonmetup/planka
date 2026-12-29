const { buildPurgeDate, collectTrashedPageIds } = require('../../../utils/guides');

module.exports = {
  async fn() {
    const { currentUser } = this.req;
    const { spaces, trashedSpaces, trashedPages, allPages } = await sails.helpers.guides.getTree();

    const items = [
      ...trashedSpaces.map((space) => ({
        ..._.pick(space, ['id', 'deletedAt', 'deletedByUserId']),
        type: 'space',
        title: space.name,
        pagesTotal: allPages.filter(({ spaceId }) => spaceId === space.id).length,
      })),
      ...trashedPages.map((page) => ({
        ..._.pick(page, ['id', 'title', 'deletedAt', 'deletedByUserId']),
        type: 'page',
        spaceName: spaces.find(({ id }) => id === page.spaceId).name,
        pagesTotal: collectTrashedPageIds(allPages, page.id).length,
      })),
    ]
      .map((item) => ({ ...item, purgeAt: buildPurgeDate(item.deletedAt) }))
      .sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));

    const userIds = _.uniq(_.compact(_.map(items, 'deletedByUserId')));
    const users = userIds.length > 0 ? await User.qm.getByIds(userIds) : [];

    return {
      items,
      included: {
        users: sails.helpers.users
          .presentMany(users, currentUser)
          .map((user) => _.pick(user, ['id', 'name'])),
      },
    };
  },
};
