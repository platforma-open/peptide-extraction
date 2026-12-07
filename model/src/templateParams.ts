import type { PlRef } from "@platforma-sdk/model";
import { plRefsEqual } from "@platforma-sdk/model";
import type { BlockParams } from "@platforma-open/milaboratories.peptide-profiling.kind";
import type { BlockData } from "./index";

/**
 * The value a fresh block starts with for each setting that has one. A field the params leave
 * out is set back to it.
 */
export const settingDefaults = {
  useWildcards: true,
  minReadsPerConsensus: 2,
  minUmiQuality: 20,
  errorBudget: 10,
  maxIndels: 1,
  autoR1OnlyAssembly: true,
  filterInvalidPeptides: true,
  removeReadSingletons: false,
} as const satisfies BlockParams;

/**
 * What a project template carries for this block: everything the scientist
 * authored, and nothing the block can work out for itself.
 *
 * The inverse of `applyParams`. Kept as its own function rather than inlined
 * into the model so the pair can be exercised as a round trip in a unit test.
 */
export function deriveTemplateParams(data: BlockData): BlockParams {
  return {
    input: data.input,
    presetId: data.presetId,
    pattern: data.pattern,
    useWildcards: data.useWildcards,
    unstranded: data.unstranded,
    minReadsPerConsensus: data.minReadsPerConsensus,
    minUmiQuality: data.minUmiQuality,
    errorBudget: data.errorBudget,
    maxIndels: data.maxIndels,
    autoR1OnlyAssembly: data.autoR1OnlyAssembly,
    filterInvalidPeptides: data.filterInvalidPeptides,
    removeReadSingletons: data.removeReadSingletons,
    stopCodonTypes: data.stopCodonTypes,
    stopCodonReplacements: data.stopCodonReplacements,
    perProcessMemGB: data.perProcessMemGB,
    perProcessCPUs: data.perProcessCPUs,
    customBlockLabel: data.customBlockLabel,
  };
}

/**
 * Puts a template's params onto live block data.
 *
 * Every field `deriveTemplateParams` emits is written from the params, and one the params leave
 * out is unset (or set to its default), not kept. So a count with a default that the scientist
 * emptied comes back as the default: the params cannot tell it from one they leave out. The
 * table states are kept. So are the fields
 * the UI derives from the input or the pattern, while the params leave that input or pattern as
 * it is; a new one clears them, and the UI derives them again.
 */
export function applyParams(data: BlockData, params: BlockParams): BlockData {
  const sameInput = refsEqual(data.input, params.input);
  const samePattern = data.pattern === params.pattern;
  return {
    ...data,
    input: params.input,
    presetId: params.presetId,
    pattern: params.pattern,
    useWildcards: params.useWildcards ?? settingDefaults.useWildcards,
    unstranded: params.unstranded,
    minReadsPerConsensus: params.minReadsPerConsensus ?? settingDefaults.minReadsPerConsensus,
    minUmiQuality: params.minUmiQuality ?? settingDefaults.minUmiQuality,
    errorBudget: params.errorBudget ?? settingDefaults.errorBudget,
    maxIndels: params.maxIndels ?? settingDefaults.maxIndels,
    autoR1OnlyAssembly: params.autoR1OnlyAssembly ?? settingDefaults.autoR1OnlyAssembly,
    filterInvalidPeptides: params.filterInvalidPeptides ?? settingDefaults.filterInvalidPeptides,
    removeReadSingletons: params.removeReadSingletons ?? settingDefaults.removeReadSingletons,
    stopCodonTypes: params.stopCodonTypes,
    stopCodonReplacements: params.stopCodonReplacements,
    perProcessMemGB: params.perProcessMemGB,
    perProcessCPUs: params.perProcessCPUs,
    customBlockLabel: params.customBlockLabel,
    // The input's label and pairedness describe the input. A stale pairedness would make the
    // args lambda check the pattern against the wrong dataset.
    defaultBlockLabel: sameInput ? data.defaultBlockLabel : undefined,
    inputIsPairedEnd: sameInput ? data.inputIsPairedEnd : undefined,
    // The pattern editor parses the pattern into its parts.
    patternParts: samePattern ? data.patternParts : undefined,
  };
}

// Internals

function refsEqual(a: PlRef | undefined, b: PlRef | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  return plRefsEqual(a, b);
}
