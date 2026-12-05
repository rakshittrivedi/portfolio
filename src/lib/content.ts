export type ArchNodeKind = 'source' | 'process' | 'output' | 'store';

export interface ArchNode {
  id: string;
  label: string;
  x: number;
  y: number;
  kind: ArchNodeKind;
  detail: string;
  concept?: boolean;
}

export interface ArchEdge {
  from: string;
  to: string;
  animated: boolean;
  label?: string;
}

export interface ArchMeta {
  title: string;
  narration: string;
  concept?: boolean;
  disclaimer?: string;
  facts?: Record<string, string | number>;
}

export interface ArchParadigm {
  id: string;
  label: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
}

export interface ArchData {
  nodes: ArchNode[];
  edges: ArchEdge[];
  meta: ArchMeta;
  paradigms?: ArchParadigm[];
}

export interface KBAction {
  navigate: string;
}

export interface KBEntry {
  id: string;
  keywords: string[];
  answer: string;
  action?: KBAction;
}

const VALID_ID_RE = /^[a-z0-9-]+$/;
const VALID_NODE_KINDS = new Set<ArchNodeKind>(['source', 'process', 'output', 'store']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid content field "${field}": expected string`);
  }
  return value;
}

function assertUnitCoordinate(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(`Invalid coordinate "${field}": expected finite number in [0, 1]`);
  }
  return value;
}

function parseNode(raw: unknown, prefix: string): ArchNode {
  if (!isRecord(raw)) {
    throw new Error(`Invalid ArchNode at ${prefix}`);
  }
  const id = assertString(raw.id, `${prefix}.id`);
  const label = assertString(raw.label, `${prefix}.label`);
  const detail = assertString(raw.detail, `${prefix}.detail`);
  const kindRaw = assertString(raw.kind, `${prefix}.kind`) as ArchNodeKind;
  if (!VALID_NODE_KINDS.has(kindRaw)) {
    throw new Error(`Invalid ArchNode kind "${kindRaw}" at ${prefix}`);
  }
  const x = assertUnitCoordinate(raw.x, `${prefix}.x`);
  const y = assertUnitCoordinate(raw.y, `${prefix}.y`);
  if (raw.concept !== undefined && typeof raw.concept !== 'boolean') {
    throw new Error(`Invalid ArchNode concept flag at ${prefix}`);
  }

  return {
    id,
    label,
    x,
    y,
    kind: kindRaw,
    detail,
    ...(raw.concept !== undefined ? { concept: raw.concept } : {}),
  };
}

function parseEdge(raw: unknown, prefix: string): ArchEdge {
  if (!isRecord(raw)) {
    throw new Error(`Invalid ArchEdge at ${prefix}`);
  }
  const from = assertString(raw.from, `${prefix}.from`);
  const to = assertString(raw.to, `${prefix}.to`);
  if (typeof raw.animated !== 'boolean') {
    throw new Error(`Invalid ArchEdge animated flag at ${prefix}`);
  }
  if (raw.label !== undefined && typeof raw.label !== 'string') {
    throw new Error(`Invalid ArchEdge label at ${prefix}`);
  }

  return {
    from,
    to,
    animated: raw.animated,
    ...(raw.label !== undefined ? { label: raw.label } : {}),
  };
}

function parseGraph(
  rawNodes: unknown,
  rawEdges: unknown,
  scope: string,
): { nodes: ArchNode[]; edges: ArchEdge[] } {
  if (!Array.isArray(rawNodes) || !Array.isArray(rawEdges)) {
    throw new Error(`Invalid ${scope}: nodes and edges must be arrays`);
  }

  const nodes = rawNodes.map((n, idx) => parseNode(n, `${scope}.nodes[${idx}]`));
  const nodeIds = new Set<string>();
  for (const node of nodes) {
    if (nodeIds.has(node.id)) {
      throw new Error(`Duplicate node id "${node.id}" in ${scope}`);
    }
    nodeIds.add(node.id);
  }

  const edges = rawEdges.map((e, idx) => parseEdge(e, `${scope}.edges[${idx}]`));
  for (const edge of edges) {
    if (!nodeIds.has(edge.from)) {
      throw new Error(`Dangling edge.from "${edge.from}" in ${scope}`);
    }
    if (!nodeIds.has(edge.to)) {
      throw new Error(`Dangling edge.to "${edge.to}" in ${scope}`);
    }
  }

  return { nodes, edges };
}

export function parseArchData(raw: unknown): ArchData {
  if (!isRecord(raw)) {
    throw new Error('Invalid ArchData: expected object');
  }
  if (!isRecord(raw.meta)) {
    throw new Error('Invalid ArchData: missing meta object');
  }

  const title = assertString(raw.meta.title, 'meta.title');
  const narration = assertString(raw.meta.narration, 'meta.narration');
  if (raw.meta.concept !== undefined && typeof raw.meta.concept !== 'boolean') {
    throw new Error('Invalid ArchData: meta.concept must be boolean');
  }
  if (raw.meta.disclaimer !== undefined && typeof raw.meta.disclaimer !== 'string') {
    throw new Error('Invalid ArchData: meta.disclaimer must be string');
  }

  let facts: Record<string, string | number> | undefined;
  if (raw.meta.facts !== undefined) {
    if (!isRecord(raw.meta.facts)) {
      throw new Error('Invalid ArchData: meta.facts must be an object');
    }
    facts = {};
    for (const [k, v] of Object.entries(raw.meta.facts)) {
      if (typeof v !== 'string' && typeof v !== 'number') {
        throw new Error(`Invalid ArchData: meta.facts.${k} must be string or number`);
      }
      facts[k] = v;
    }
  }

  const graph = parseGraph(raw.nodes, raw.edges, 'root');

  let paradigms: ArchParadigm[] | undefined;
  if (raw.paradigms !== undefined) {
    if (!Array.isArray(raw.paradigms)) {
      throw new Error('Invalid ArchData: paradigms must be an array');
    }
    paradigms = raw.paradigms.map((p, idx) => {
      if (!isRecord(p)) {
        throw new Error(`Invalid ArchParadigm at index ${idx}`);
      }
      const paradigmGraph = parseGraph(p.nodes, p.edges, `paradigms[${idx}]`);
      return {
        id: assertString(p.id, `paradigms[${idx}].id`),
        label: assertString(p.label, `paradigms[${idx}].label`),
        ...paradigmGraph,
      };
    });
  }

  return {
    ...graph,
    meta: {
      title,
      narration,
      ...(raw.meta.concept !== undefined ? { concept: raw.meta.concept } : {}),
      ...(raw.meta.disclaimer !== undefined ? { disclaimer: raw.meta.disclaimer } : {}),
      ...(facts ? { facts } : {}),
    },
    ...(paradigms ? { paradigms } : {}),
  };
}

export function parseKB(raw: unknown): KBEntry[] {
  if (!Array.isArray(raw)) {
    throw new Error('Invalid navigator KB: expected array');
  }

  return raw.map((entry, idx) => {
    if (!isRecord(entry)) {
      throw new Error(`Invalid KBEntry at index ${idx}`);
    }
    const id = assertString(entry.id, `kb[${idx}].id`);
    const answer = assertString(entry.answer, `kb[${idx}].answer`);
    if (!Array.isArray(entry.keywords) || !entry.keywords.every((k) => typeof k === 'string')) {
      throw new Error(`Invalid KBEntry keywords at index ${idx}`);
    }

    let action: KBAction | undefined;
    if (entry.action !== undefined) {
      if (!isRecord(entry.action) || typeof entry.action.navigate !== 'string') {
        throw new Error(`Invalid KBEntry action at index ${idx}`);
      }
      action = { navigate: entry.action.navigate };
    }

    return {
      id,
      keywords: entry.keywords,
      answer,
      ...(action ? { action } : {}),
    };
  });
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }
  return response.text();
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }
  return response.json() as Promise<unknown>;
}

/**
 * Loads raw markdown for the portfolio story bible.
 */
export async function loadStory(): Promise<string> {
  return fetchText('/content/story.md');
}

/**
 * Loads and validates the Navigator knowledge base entries.
 */
export async function loadKB(): Promise<KBEntry[]> {
  const raw = await fetchJson('/content/navigator-kb.json');
  return parseKB(raw);
}

/**
 * Loads and validates a project's architecture diagram specification.
 */
export async function loadArchitecture(id: string): Promise<ArchData> {
  if (!VALID_ID_RE.test(id)) {
    throw new Error(`Invalid architecture id "${id}"`);
  }
  const raw = await fetchJson(`/content/architectures/${id}.json`);
  return parseArchData(raw);
}
