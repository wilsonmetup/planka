import buildGraph from './graph';

const commit = (hash, ...parents) => ({ hash, parents });

describe('buildGraph', () => {
  test('keeps a linear history in one lane', () => {
    const { rows, laneCount } = buildGraph([commit('c', 'b'), commit('b', 'a'), commit('a')]);

    expect(laneCount).toBe(1);
    expect(rows.map(({ lane }) => lane)).toEqual([0, 0, 0]);
    expect(rows[2].edges).toEqual([[0, 0, 0, 1]]);
  });

  test('opens a lane for a merge and closes it at the fork', () => {
    const { rows, laneCount } = buildGraph([
      commit('m', 'x', 'y'),
      commit('y', 'a'),
      commit('x', 'a'),
      commit('a'),
    ]);

    expect(laneCount).toBe(2);
    expect(rows.map(({ lane }) => lane)).toEqual([0, 1, 0, 0]);
    expect(rows[0].edges).toEqual([
      [0, 1, 0, 2],
      [0, 1, 1, 2],
    ]);
    expect(rows[3].edges).toEqual([
      [0, 0, 0, 1],
      [1, 0, 0, 1],
    ]);
  });

  test('reuses a lane left free', () => {
    const { laneCount } = buildGraph([
      commit('t1', 'b'),
      commit('b'),
      commit('t2', 'd'),
      commit('d'),
    ]);

    expect(laneCount).toBe(1);
  });
});
