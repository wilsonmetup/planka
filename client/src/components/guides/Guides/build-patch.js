// Differences between two texts, in the format read by SplitDiff; the limits keep a huge text from freezing the page.

import { structuredPatch } from 'diff';

const CONTEXT_LINES = 3;
const MAX_LINES = 2500;
const TIMEOUT = 1000;

const IMAGE_REGEX = /data:[^;,\s)]+;base64,[A-Za-z0-9+/=]+/g;

const buildPatch = (olderText, newerText) => {
  const images = [];

  const prepare = (text) => {
    const result = text
      .replace(IMAGE_REGEX, (image) => {
        if (!images.includes(image)) {
          images.push(image);
        }

        return `immagine incorporata ${images.indexOf(image) + 1}`;
      })
      .replace(/\r\n/g, '\n')
      .trimEnd();

    return result && `${result}\n`;
  };

  const result = structuredPatch(
    '',
    '',
    prepare(olderText),
    prepare(newerText),
    undefined,
    undefined,
    { context: CONTEXT_LINES, timeout: TIMEOUT },
  );

  const lines = result
    ? result.hunks.flatMap((hunk) => [
        `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`,
        ...hunk.lines,
      ])
    : [];

  return {
    patch: lines.slice(0, MAX_LINES).join('\n'),
    isTruncated: lines.length > MAX_LINES,
    isTooDifferent: !result,
  };
};

export default buildPatch;
