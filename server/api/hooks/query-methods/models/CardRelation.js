const SEARCH_LIMIT = 10;

const createOne = (values) => CardRelation.create({ ...values }).fetch();

const getByCardId = (cardId) =>
  CardRelation.find({ or: [{ firstCardId: cardId }, { secondCardId: cardId }] }).sort('id');

const deleteOne = (criteria) => CardRelation.destroyOne(criteria);

const deleteByCardIds = (cardIdOrIds) =>
  CardRelation.destroy({
    or: [{ firstCardId: cardIdOrIds }, { secondCardId: cardIdOrIds }],
  }).fetch();

// Same access rule as helpers/guides/get-visible-cards, applied while searching.
const searchCandidateIds = async (cardId, { id, parts }, user) => {
  if (!id && parts.length === 0) {
    return [];
  }

  const values = [cardId, user.id, user.role === User.Roles.ADMIN];
  const matches = [];

  if (id) {
    values.push(id);
    matches.push(`card.id = $${values.length}::bigint`);
  }

  if (parts.length > 0) {
    const conditions = parts.map((part) => {
      values.push(part);
      return `strpos(lower(card.name), $${values.length}::text) > 0`;
    });

    matches.push(`(${conditions.join(' AND ')})`);
  }

  const { rows } = await sails.sendNativeQuery(
    `SELECT card.id
    FROM card
    JOIN list ON list.id = card.list_id
    JOIN board ON board.id = card.board_id
    JOIN project ON project.id = board.project_id
    WHERE card.id <> $1::bigint
      AND list.type <> 'trash'
      AND (${matches.join(' OR ')})
      AND (
        ($3::boolean AND project.owner_project_manager_id IS NULL)
        OR EXISTS (
          SELECT 1 FROM project_manager
          WHERE project_manager.project_id = project.id AND project_manager.user_id = $2::bigint
        )
        OR EXISTS (
          SELECT 1 FROM board_membership
          WHERE board_membership.board_id = board.id AND board_membership.user_id = $2::bigint
        )
      )
      AND NOT EXISTS (
        SELECT 1 FROM card_relation
        WHERE (first_card_id = $1::bigint AND second_card_id = card.id)
          OR (second_card_id = $1::bigint AND first_card_id = card.id)
      )
    ORDER BY card.id DESC
    LIMIT ${SEARCH_LIMIT}`,
    values,
  );

  return rows.map((row) => row.id);
};

module.exports = {
  createOne,
  getByCardId,
  deleteOne,
  deleteByCardIds,
  searchCandidateIds,
};
