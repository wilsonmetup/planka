// Rules of the text search over "Guide" and "Document"; matching and stemming are up to PostgreSQL.

const MAX_WORDS = 10;
const EXCERPT_LENGTH = 200;
const PREVIEW_LENGTH = 4000;

const MARK_START = '\uE000';
const MARK_STOP = '\uE001';

const extractWords = (query) => (query.match(/[\p{L}\p{N}]+/gu) || []).slice(0, MAX_WORDS);

const buildQueries = (words) => {
  const terms = words
    .filter(({ stem }) => stem)
    .map(({ stem, exact }) => (stem === exact ? stem : `(${stem} | ${exact})`));

  if (terms.length > 0) {
    return { all: terms.join(' & '), any: terms.join(' | ') };
  }

  const { exact } = words[words.length - 1] || {};
  return exact ? { all: exact, any: exact } : null;
};

const cleanMarkdown = (text) =>
  text
    .replace(/data:[^;,\s)]+;base64,[A-Za-z0-9+/=]+/g, '')
    .replace(/[\uE000\uE001]/g, '')
    .replace(/!?\[([^\]\n]*)\]\([^)\n]*\)/g, '$1')
    .replace(/<\/?[a-z][^>\n]*>/gi, ' ')
    .replace(/^[ \t]*(```|~~~).*$/gm, '')
    .replace(/^[ \t]*\|?[ \t]*:?-{3,}[-|: \t]*$/gm, '')
    .replace(/^[ \t]*\|[ \t]*|[ \t]*\|[ \t]*$/gm, '')
    .replace(/[ \t]*\|[ \t]*/g, ' · ')
    .replace(/\*\*|`/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const splitSections = (content) => {
  const sections = [];
  const occurrences = {};
  let section = { title: '', occurrence: 0, lines: [] };
  let fence = null;

  const close = () => {
    const body = section.lines.join('\n');

    if (section.title || body.trim()) {
      sections.push({ title: section.title, occurrence: section.occurrence, body });
    }
  };

  (content || '').split(/\r?\n/).forEach((line) => {
    const [, marker] = line.match(/^\s*(```|~~~)/) || [];

    if (marker && (!fence || fence === marker)) {
      fence = fence ? null : marker;
    }

    const [, heading] = (!fence && !marker && line.match(/^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/)) || [];

    if (heading) {
      close();

      const title = cleanMarkdown(heading);
      const occurrence = occurrences[title] || 0;

      occurrences[title] = occurrence + 1;
      section = { title, occurrence, lines: [] };
    } else {
      section.lines.push(line);
    }
  });

  close();
  return sections;
};

const getMarkedRanges = (text, markedTexts) => {
  const ranges = [];

  markedTexts.forEach((marked) => {
    const found = [];
    let position = 0;

    [...marked].forEach((char) => {
      if (char === MARK_START) {
        found.push([position, position]);
      } else if (char === MARK_STOP) {
        found[found.length - 1][1] = position;
      } else {
        position += char.length;
      }
    });

    if (position === text.length) {
      ranges.push(...found);
    }
  });

  return ranges
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .reduce((result, [start, end]) => {
      const last = result[result.length - 1];

      if (last && start < last[1]) {
        last[1] = Math.max(last[1], end);
      } else {
        result.push([start, end]);
      }

      return result;
    }, []);
};

const buildParts = (text, ranges, start, end) => {
  const parts = [];
  let position = start;

  const add = (to, isMatch) => {
    if (to > position) {
      parts.push({ isMatch, text: text.slice(position, to) });
      position = to;
    }
  };

  ranges
    .filter((range) => range[0] >= start && range[1] <= end)
    .forEach((range) => {
      add(range[0], false);
      add(range[1], true);
    });

  add(end, false);

  if (start > 0) {
    parts.unshift({ isMatch: false, text: '…' });
  }

  if (end < text.length) {
    parts.push({ isMatch: false, text: '…' });
  }

  return parts;
};

const mergeParts = (parts) =>
  parts.reduce((result, part) => {
    const last = result[result.length - 1];

    if (last && last.isMatch === part.isMatch) {
      last.text += part.text;
    } else {
      result.push({ ...part });
    }

    return result;
  }, []);

const alignStart = (text, position) => {
  const space = text.slice(0, position).search(/\s\S*$/);
  return space === -1 ? 0 : space + 1;
};

const alignEnd = (text, position) => {
  if (position >= text.length) {
    return text.length;
  }

  const space = text.slice(0, position).search(/\s\S*$/);
  return space === -1 ? position : space;
};

const pickExcerpt = (text, ranges) => {
  const [best] = ranges
    .map(([start]) => ({
      start,
      total: ranges.filter((range) => range[0] >= start && range[1] <= start + EXCERPT_LENGTH - 40)
        .length,
    }))
    .sort((a, b) => b.total - a.total || a.start - b.start);

  const isShort = text.length <= EXCERPT_LENGTH;
  const start = isShort || !best ? 0 : alignStart(text, Math.max(0, best.start - 40));
  const end = alignEnd(text, isShort ? text.length : start + EXCERPT_LENGTH);

  return mergeParts(buildParts(text, ranges, start, Math.max(end, start))).map((part) => ({
    text: part.text.replace(/\s+/g, ' '),
    isMatch: part.isMatch,
  }));
};

const pickPreview = (text, ranges) => {
  const [[first] = [0]] = ranges;
  const start =
    first < PREVIEW_LENGTH / 2 ? 0 : text.lastIndexOf('\n', Math.max(0, first - 300)) + 1;

  return mergeParts(
    buildParts(text, ranges, start, alignEnd(text, Math.min(text.length, start + PREVIEW_LENGTH))),
  );
};

module.exports = {
  MARK_START,
  MARK_STOP,

  extractWords,
  buildQueries,
  cleanMarkdown,
  splitSections,
  getMarkedRanges,
  pickExcerpt,
  pickPreview,
};
