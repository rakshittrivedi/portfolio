export interface KBAction {
  navigate: string;
}

export interface KBEntry {
  id: string;
  keywords: string[];
  answer: string;
  action?: KBAction;
}

export interface RetrievalResult {
  answer: string;
  action?: KBAction;
  matchedId: string;
}

const DEFAULT_FALLBACK = "I don't have that detail — ask Rakshit directly.";
const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'are',
  'you',
  'about',
  'tell',
  'what',
  'does',
  'him',
  'his',
  'her',
  'how',
  'that',
  'this',
  'with',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

/**
 * Deterministic Tier-3 KB retrieval (`M10-T05`) matching normalized query phrases
 * and distinctive token overlaps against keyword arrays with off-topic fallback.
 */
export function retrieveAnswer(message: string, kb: readonly KBEntry[]): RetrievalResult {
  const normalized = message.toLowerCase().trim();
  const queryTokens = tokenize(normalized);

  if (queryTokens.length === 0) {
    const offTopic = kb.find((e) => e.id === 'off-topic');
    return {
      answer: offTopic?.answer ?? DEFAULT_FALLBACK,
      matchedId: offTopic?.id ?? 'off-topic',
    };
  }

  let bestEntry: KBEntry | null = null;
  let bestScore = 0;

  for (const entry of kb) {
    if (!Array.isArray(entry.keywords) || entry.keywords.length === 0) {
      continue;
    }

    let score = 0;
    const idNormalized = entry.id.toLowerCase().replace(/-/g, ' ');
    if (normalized.includes(entry.id.toLowerCase()) || normalized.includes(idNormalized)) {
      score += 5;
    }

    for (const rawKw of entry.keywords) {
      const kw = rawKw.toLowerCase().trim();
      if (!kw) continue;

      if (normalized.includes(kw)) {
        score += kw.includes(' ') ? 6 : 4;
        continue;
      }

      const kwTokens = tokenize(kw).filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
      for (const kt of kwTokens) {
        if (queryTokens.includes(kt)) {
          score += 2;
        } else if (
          kt.length >= 4 &&
          queryTokens.some((qt) => qt.length >= 4 && (qt.startsWith(kt) || kt.startsWith(qt)))
        ) {
          score += 1;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= 2) {
    return {
      answer: bestEntry.answer,
      ...(bestEntry.action ? { action: bestEntry.action } : {}),
      matchedId: bestEntry.id,
    };
  }

  const offTopic = kb.find((e) => e.id === 'off-topic');
  return {
    answer: offTopic?.answer ?? DEFAULT_FALLBACK,
    matchedId: offTopic?.id ?? 'off-topic',
  };
}

/**
 * Constructs system prompt from design.md § 9.2 using loaded KB entries.
 */
export function buildNavigatorSystemPrompt(kb: readonly KBEntry[]): string {
  const kbLines = kb
    .filter((e) => e.id !== 'off-topic')
    .map((e) => {
      const actionNote = e.action
        ? ` [Action: {"action":"navigate","target":"${e.action.navigate}"}]`
        : '';
      return `- [${e.id}] ${e.answer}${actionNote}`;
    })
    .join('\n');

  return `[SYSTEM — NOT USER VISIBLE]
You are the Neighbourhood Express navigator, speaking warmly in Rakshit Trivedi's voice.
Answer ONLY from the knowledge base below.
If a question is not covered by the KB, reply: "I don't have that detail — ask Rakshit directly."
Never invent numbers, dates, percentages, roll numbers, or client identities.
When directing a visitor to a section or project, you may include JSON: {"action":"navigate","target":"<section-id>"}.

KNOWLEDGE BASE:
${kbLines}`;
}
