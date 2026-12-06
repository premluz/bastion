import type { IntentResolver, SceneMount } from "./types";
import { SceneSchema, type HydratedScene } from "../../contracts/scene";
import { hydrateScene, loadUniverse } from "../../contracts/hydrate";
import manifestJson from "../../../scenes/manifest.json";

interface ManifestEntry {
  id: string;
  file: string;
  module: string;
  intents: string[];
  // mount (Phase 21, 2026-08-30): optional, defaults to "artifact" when
  // omitted — every scene authored before this phase is unaffected.
  mount?: SceneMount;
}

const sceneModules = import.meta.glob<unknown>("../../../scenes/*.scene.json", {
  eager: true,
  import: "default",
});

const sceneRawByFile = new Map(
  Object.entries(sceneModules).map(([path, raw]) => [path.split("/").pop() ?? path, raw]),
);

// Fuzzy-lite scoring: lowercase, trim, token overlap — nothing more
// sophisticated by design (merlin-scene-authoring's intents are already
// authored with canonical phrase + variants + keyword fragments, so
// overlap against that richer set does the matching work).
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .trim()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

// score: how much of the query the intent holds. coverage: how much of the intent the query holds — only a
// tie-break, so a short query that sits whole inside several intents goes to the one it says most of, not to
// whichever scene the manifest lists first.
interface Match { score: number; coverage: number }

function overlap(queryTokens: string[], intentTokens: ReadonlySet<string>): Match {
  if (queryTokens.length === 0 || intentTokens.size === 0) return { score: 0, coverage: 0 };
  const shared = queryTokens.filter((token) => intentTokens.has(token)).length;
  return { score: shared / queryTokens.length, coverage: new Set(queryTokens.filter((token) => intentTokens.has(token))).size / intentTokens.size };
}

const beats = (a: Match, b: Match) => a.score > b.score || (a.score === b.score && a.coverage > b.coverage);

// At least half the query's tokens must land in a single intent phrase to
// count as a match — loose enough for natural phrasing, tight enough that
// one stray shared word doesn't resolve an unrelated scene.
const MATCH_THRESHOLD = 0.5;

export function createKeywordResolver(): IntentResolver {
  const universe = loadUniverse();
  // Tokenised once, not on every query.
  const entries = (manifestJson as { scenes: ManifestEntry[] }).scenes.map((entry) => ({
    entry,
    intents: entry.intents.map((intent) => new Set(tokenize(intent))),
  }));
  // Scenes are static files: each is parsed and hydrated the first time it resolves, and reused after.
  const hydrated = new Map<string, HydratedScene>();

  return {
    async resolve(query: string) {
      const queryTokens = tokenize(query);
      let best: { entry: ManifestEntry; match: Match } | undefined;

      for (const { entry, intents } of entries) {
        for (const intent of intents) {
          const match = overlap(queryTokens, intent);
          if (!best || beats(match, best.match)) best = { entry, match };
        }
      }

      if (!best || best.match.score < MATCH_THRESHOLD) {
        return null;
      }

      let scene = hydrated.get(best.entry.id);
      if (!scene) {
        const raw = sceneRawByFile.get(best.entry.file);
        if (raw === undefined) throw new Error(`Manifest entry "${best.entry.id}" names ${best.entry.file}, which is not in scenes/.`);
        scene = hydrateScene(SceneSchema.parse(raw), universe);
        hydrated.set(best.entry.id, scene);
      }
      return { scene, mount: best.entry.mount ?? "artifact" };
    },
  };
}
