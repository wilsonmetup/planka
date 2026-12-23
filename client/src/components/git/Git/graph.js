// Assigns a lane to every commit; edges are [fromLane, fromY, toLane, toY] with y 0 top, 1 commit, 2 bottom.

const takeFreeLane = (lanes) => {
  const index = lanes.indexOf(null);
  return index < 0 ? lanes.length : index;
};

const buildGraph = (commits) => {
  let lanes = [];
  let laneCount = 0;

  const rows = commits.map(({ hash, parents }) => {
    const edges = [];
    const isExpected = lanes.includes(hash);
    const lane = isExpected ? lanes.indexOf(hash) : takeFreeLane(lanes);

    lanes.forEach((expected, index) => {
      if (expected === hash) {
        edges.push([index, 0, lane, 1]);
      } else if (expected) {
        edges.push([index, 0, index, 2]);
      }
    });

    lanes = lanes.map((expected) => (expected === hash ? null : expected));
    lanes[lane] = null;

    parents.forEach((parent, position) => {
      let target = position === 0 ? lane : lanes.indexOf(parent);

      if (target < 0) {
        target = takeFreeLane(lanes);
      }

      lanes[target] = parent;
      edges.push([lane, 1, target, 2]);
    });

    laneCount = Math.max(laneCount, lanes.length, lane + 1);

    while (lanes.length > 0 && lanes[lanes.length - 1] === null) {
      lanes.pop();
    }

    return { lane, edges };
  });

  return { rows, laneCount };
};

export default buildGraph;
