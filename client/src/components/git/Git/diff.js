// Turns the patch of one file into rows with the old version on the left and the new one on the right.

const HUNK_REGEX = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

export const parsePatch = (patch) => {
  const rows = [];
  let removed = [];
  let added = [];
  let oldNumber = null;
  let newNumber = null;

  const flush = () => {
    for (let index = 0; index < Math.max(removed.length, added.length); index += 1) {
      rows.push({ left: removed[index] || null, right: added[index] || null });
    }

    removed = [];
    added = [];
  };

  patch.split('\n').forEach((line) => {
    const match = line.match(HUNK_REGEX);

    if (match) {
      flush();
      oldNumber = Number(match[1]);
      newNumber = Number(match[2]);
      rows.push({ hunk: line });
      return;
    }

    if (oldNumber === null) {
      return;
    }

    const text = line.slice(1);

    if (line[0] === '-') {
      removed.push({ number: oldNumber, text, isChanged: true });
      oldNumber += 1;
    } else if (line[0] === '+') {
      added.push({ number: newNumber, text, isChanged: true });
      newNumber += 1;
    } else if (line[0] === ' ') {
      flush();
      rows.push({
        left: { number: oldNumber, text, isChanged: false },
        right: { number: newNumber, text, isChanged: false },
      });
      oldNumber += 1;
      newNumber += 1;
    }
  });

  flush();

  return rows;
};

export default parsePatch;
