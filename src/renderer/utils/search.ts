export type MatchType = 'none' | 'substring' | 'fuzzy';

export interface MatchInfo {
  matched: boolean;
  type: MatchType;
  score: number;
  start?: number;
  length?: number;
  indices?: number[];
}

export interface HighlightPart {
  text: string;
  highlight: boolean;
}

const normalize = (value: string) => value.toLowerCase();

export const matchText = (text: string, query: string): MatchInfo => {
  const normalizedQuery = normalize(query.trim());
  if (!normalizedQuery) {
    return { matched: true, type: 'none', score: 0 };
  }

  const normalizedText = normalize(text);
  const index = normalizedText.indexOf(normalizedQuery);
  if (index !== -1) {
    return {
      matched: true,
      type: 'substring',
      score: 100 - index,
      start: index,
      length: normalizedQuery.length,
    };
  }

  let cursor = 0;
  const indices: number[] = [];
  for (const char of normalizedQuery) {
    const found = normalizedText.indexOf(char, cursor);
    if (found === -1) {
      return { matched: false, type: 'none', score: 0 };
    }
    indices.push(found);
    cursor = found + 1;
  }

  const spread = indices[indices.length - 1] - indices[0] + 1;
  const density = normalizedQuery.length / Math.max(spread, 1);
  const score = 50 + density * 30 - indices[0];

  return {
    matched: true,
    type: 'fuzzy',
    score,
    indices,
  };
};

export const matchFolder = (folder: { name: string; path: string }, query: string): MatchInfo => {
  const nameMatch = matchText(folder.name, query);
  const pathMatch = matchText(folder.path, query);

  if (nameMatch.matched && pathMatch.matched) {
    const boostedName = { ...nameMatch, score: nameMatch.score + 10 };
    return boostedName.score >= pathMatch.score ? boostedName : pathMatch;
  }

  if (nameMatch.matched) {
    return { ...nameMatch, score: nameMatch.score + 10 };
  }

  return pathMatch.matched ? pathMatch : { matched: false, type: 'none', score: 0 };
};

export const getHighlightParts = (text: string, query: string): HighlightPart[] => {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [{ text, highlight: false }];
  }

  const match = matchText(text, query);
  if (!match.matched || match.type === 'none') {
    return [{ text, highlight: false }];
  }

  if (match.type === 'substring' && match.start !== undefined && match.length) {
    const start = match.start;
    const end = start + match.length;
    return [
      { text: text.slice(0, start), highlight: false },
      { text: text.slice(start, end), highlight: true },
      { text: text.slice(end), highlight: false },
    ].filter((part) => part.text.length > 0);
  }

  if (match.type === 'fuzzy' && match.indices) {
    const highlightSet = new Set(match.indices);
    const parts: HighlightPart[] = [];
    let buffer = '';
    let bufferHighlight = false;

    for (let i = 0; i < text.length; i += 1) {
      const isHighlight = highlightSet.has(i);
      if (i === 0) {
        bufferHighlight = isHighlight;
        buffer = text[i];
        continue;
      }

      if (isHighlight === bufferHighlight) {
        buffer += text[i];
      } else {
        parts.push({ text: buffer, highlight: bufferHighlight });
        buffer = text[i];
        bufferHighlight = isHighlight;
      }
    }

    if (buffer) {
      parts.push({ text: buffer, highlight: bufferHighlight });
    }

    return parts;
  }

  return [{ text, highlight: false }];
};
