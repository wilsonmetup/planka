const createOne = (values) => GitComment.create({ ...values }).fetch();

const getByCommit = (repositoryId, commitHash) =>
  GitComment.find({ repositoryId, commitHash }).sort('id');

const getHashesByRepositoryId = async (repositoryId) => {
  const comments = await GitComment.find({ where: { repositoryId }, select: ['commitHash'] });

  return comments.map(({ commitHash }) => commitHash);
};

const getOneById = (id) => GitComment.findOne(id);

const deleteOne = (criteria) => GitComment.destroyOne(criteria);

const deleteByRepositoryId = (repositoryId) => GitComment.destroy({ repositoryId }).fetch();

module.exports = {
  createOne,
  getByCommit,
  getHashesByRepositoryId,
  getOneById,
  deleteOne,
  deleteByRepositoryId,
};
