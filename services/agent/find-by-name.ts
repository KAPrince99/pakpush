export type AgentFindOutcome = "listed" | "found" | "ambiguous" | "not_found";

export type AgentFindResult<Match, Option> = {
  outcome: AgentFindOutcome;
  query: string | null;
  match: Match | null;
  /** Names only. The id is returned only on a real match. */
  options: Option[];
};

const FILLER_WORDS = new Set([
  "a",
  "an",
  "and",
  "in",
  "my",
  "of",
  "on",
  "pair",
  "some",
  "the",
  "with",
]);

function nameTokens(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((token) => {
      const singular =
        token.length > 3 && token.endsWith("s") && !token.endsWith("ss")
          ? token.slice(0, -1)
          : token;
      return singular === "gray" ? "grey" : singular;
    });
}

/**
 * Finds one entry by the words the seller used. An exact name wins. Otherwise
 * every meaningful word must appear in the entry's name. It never picks between
 * several matches.
 */
export function findByName<Entry extends { name: string }, Option>(input: {
  entries: Entry[];
  name?: string;
  toOption: (entry: Entry) => Option;
  /** Words that describe the kind of thing, such as "background". */
  kindWords?: string[];
  /** Narrows entries using a kind word, such as "bottom". */
  narrow?: (entries: Entry[], queryTokens: string[]) => Entry[];
}): AgentFindResult<Entry, Option> {
  const query = input.name?.trim() || null;
  if (!query) {
    return {
      outcome: "listed",
      query: null,
      match: null,
      options: input.entries.map(input.toOption),
    };
  }

  const queryTokens = nameTokens(query);
  const exactName = queryTokens
    .filter((token) => !FILLER_WORDS.has(token))
    .join(" ");
  const exact = input.entries.filter(
    (entry) =>
      nameTokens(entry.name)
        .filter((token) => !FILLER_WORDS.has(token))
        .join(" ") === exactName,
  );

  const narrowed = input.narrow?.(input.entries, queryTokens) ?? input.entries;
  const kindWords = new Set(input.kindWords ?? []);
  const words = queryTokens.filter(
    (token) => !FILLER_WORDS.has(token) && !kindWords.has(token),
  );
  const matches =
    exact.length > 0
      ? exact
      : narrowed.filter((entry) => {
          const entryTokens = nameTokens(entry.name);
          return words.every((word) => entryTokens.includes(word));
        });

  if (matches.length === 1) {
    return { outcome: "found", query, match: matches[0], options: [] };
  }

  return {
    outcome: matches.length > 1 ? "ambiguous" : "not_found",
    query,
    match: null,
    options: (matches.length > 1 ? matches : narrowed).map(input.toOption),
  };
}
