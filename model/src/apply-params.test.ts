import type { PlDataTableStateV2, PlRef } from "@platforma-sdk/model";
import { createPlDataTableStateV2 } from "@platforma-sdk/model";
import { describe, expect, it } from "vitest";
import type { BlockParams } from "@platforma-open/milaboratories.peptide-profiling.kind";
import { kind } from "@platforma-open/milaboratories.peptide-profiling.kind";
import type { BlockData } from "./index";
import { initBlockData } from "./index";
import { parsePattern } from "./pattern";
import { applyParams, deriveTemplateParams } from "./templateParams";

/** Params as the block receives them: they cross a JSON boundary and pass the kind's parser. */
const viaJson = (params: BlockParams): BlockParams =>
  kind.parseInitializationParams(JSON.parse(JSON.stringify(params)));

/** The data a block of this kind gets when it is created from `params`. */
const fromParams = (params: BlockParams): BlockData =>
  applyParams(initBlockData(), viaJson(params));

const datasetA: PlRef = { __isRef: true, blockId: "block-1", name: "dataset" };
const datasetB: PlRef = { __isRef: true, blockId: "block-2", name: "dataset" };

const pattern = "^(UMI:N{12})ggccatggcc(R1:N{21})gcggccgc*";
const otherPattern = "^ggccatggcc(R1:N{21})gcggccgc*";

/** A table the scientist sorted: view state, which no template carries. */
const sortedTable: PlDataTableStateV2 = JSON.parse(
  JSON.stringify({
    ...createPlDataTableStateV2(),
    stateCache: [
      {
        sourceId: "source-1",
        gridState: { sort: { sortModel: [{ colId: '{"name":"count"}', sort: "desc" }] } },
        filtersState: [],
      },
    ],
  }),
);

/** Every authored field set to something other than its default. */
const fullParams: BlockParams = {
  input: datasetA,
  presetId: "generic-amplicon-umi",
  pattern,
  useWildcards: false,
  unstranded: true,
  minReadsPerConsensus: 5,
  minUmiQuality: 30,
  errorBudget: 25,
  maxIndels: 3,
  autoR1OnlyAssembly: false,
  filterInvalidPeptides: false,
  removeReadSingletons: true,
  stopCodonTypes: ["amber", "opal"],
  stopCodonReplacements: { amber: "Q", opal: "W" },
  perProcessMemGB: 32,
  perProcessCPUs: 8,
  customBlockLabel: "Panning round 3",
};

/** A block that has been configured, opened and looked at. */
const usedBlock: BlockData = {
  ...initBlockData(),
  ...fullParams,
  defaultBlockLabel: "Sequencing data A",
  inputIsPairedEnd: false,
  // As the pattern editor stores it: parsed, with the undefined fields dropped.
  patternParts: JSON.parse(JSON.stringify(parsePattern(pattern))),
  qcTableState: sortedTable,
  resultsTableState: sortedTable,
};

const samples: [string, BlockData][] = [
  ["a fresh block", initBlockData()],
  ["a block with every setting changed", fromParams(fullParams)],
  ["a block that has been opened and looked at", usedBlock],
  ["a half-configured block", { ...initBlockData(), input: datasetB, presetId: "neb-phd-7" }],
];

const paramSets: [string, BlockParams][] = [
  ["no params", {}],
  ["every setting", fullParams],
  ["another input and pattern", { ...fullParams, input: datasetB, pattern: otherPattern }],
  ["an input only", { input: datasetB }],
  ["the falsy values a `??` would swallow", { customBlockLabel: "", errorBudget: 0 }],
];

describe("applyParams", () => {
  describe("gives the same params back whatever data it is put on", () => {
    for (const [dataName, data] of samples) {
      for (const [paramsName, params] of paramSets) {
        it(`${paramsName} on ${dataName}`, () => {
          const p = viaJson(params);
          expect(viaJson(deriveTemplateParams(applyParams(data, p)))).toEqual(
            viaJson(deriveTemplateParams(applyParams(initBlockData(), p))),
          );
        });
      }
    }
  });

  describe("changes nothing when the params are the data's own", () => {
    for (const [dataName, data] of samples) {
      it(dataName, () => {
        expect(applyParams(data, viaJson(deriveTemplateParams(data)))).toEqual(data);
      });
    }
  });

  describe("creates the block the model's init used to create from the same params", () => {
    for (const [paramsName, params] of paramSets) {
      it(paramsName, () => {
        expect(fromParams(params)).toEqual(formerInit(viaJson(params)));
      });
    }
  });

  it("gives a count the scientist emptied its default back", () => {
    // The number fields let the scientist empty a count that has a default. The params cannot
    // tell an emptied count from one they do not pin, and a block created from them gets the
    // default, so the block's own params put the default back here too.
    const emptied: BlockData = { ...usedBlock, minReadsPerConsensus: undefined };
    const applied = applyParams(emptied, viaJson(deriveTemplateParams(emptied)));

    expect(applied).toEqual({ ...emptied, minReadsPerConsensus: 2 });
  });

  it("unsets what the params leave out instead of keeping it", () => {
    const applied = applyParams(usedBlock, viaJson({ input: datasetA }));

    expect(applied.presetId).toBeUndefined();
    expect(applied.pattern).toBeUndefined();
    expect(applied.stopCodonTypes).toBeUndefined();
    expect(applied.customBlockLabel).toBeUndefined();
    expect(applied.useWildcards).toBe(true);
    expect(applied.errorBudget).toBe(10);
    expect(applied.removeReadSingletons).toBe(false);
  });

  it("keeps the table states", () => {
    const applied = applyParams(usedBlock, viaJson({ ...fullParams, input: datasetB }));

    expect(applied.qcTableState).toEqual(sortedTable);
    expect(applied.resultsTableState).toEqual(sortedTable);
  });

  it("keeps the input's label and pairedness while the input stays", () => {
    const applied = applyParams(usedBlock, viaJson({ ...fullParams, errorBudget: 0 }));

    expect(applied.defaultBlockLabel).toBe("Sequencing data A");
    expect(applied.inputIsPairedEnd).toBe(false);
    expect(applied.patternParts).toEqual(usedBlock.patternParts);
  });

  it("clears the input's label and pairedness when the input changes", () => {
    const applied = applyParams(usedBlock, viaJson({ ...fullParams, input: datasetB }));

    expect(applied.input).toEqual(datasetB);
    expect(applied.defaultBlockLabel).toBeUndefined();
    expect(applied.inputIsPairedEnd).toBeUndefined();
    expect(applied.patternParts).toEqual(usedBlock.patternParts);
  });

  it("clears the pattern's parts when the pattern changes", () => {
    const applied = applyParams(usedBlock, viaJson({ ...fullParams, pattern: otherPattern }));

    expect(applied.pattern).toBe(otherPattern);
    expect(applied.patternParts).toBeUndefined();
    expect(applied.defaultBlockLabel).toBe("Sequencing data A");
  });
});

// Internals

/** What the data model's `init` did with params before `applyParams` took that job over. */
function formerInit(params: BlockParams): BlockData {
  return {
    input: params.input,
    presetId: params.presetId,
    pattern: params.pattern,
    useWildcards: params.useWildcards ?? true,
    unstranded: params.unstranded,
    minReadsPerConsensus: params.minReadsPerConsensus ?? 2,
    minUmiQuality: params.minUmiQuality ?? 20,
    errorBudget: params.errorBudget ?? 10,
    maxIndels: params.maxIndels ?? 1,
    autoR1OnlyAssembly: params.autoR1OnlyAssembly ?? true,
    filterInvalidPeptides: params.filterInvalidPeptides ?? true,
    removeReadSingletons: params.removeReadSingletons ?? false,
    stopCodonTypes: params.stopCodonTypes,
    stopCodonReplacements: params.stopCodonReplacements,
    perProcessMemGB: params.perProcessMemGB,
    perProcessCPUs: params.perProcessCPUs,
    customBlockLabel: params.customBlockLabel,
    qcTableState: createPlDataTableStateV2(),
    resultsTableState: createPlDataTableStateV2(),
  };
}
