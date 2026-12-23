// After building workflow, with PL_ADDRESS set to a local Platforma backend:
// pnpm --dir test exec vitest run --config golden/vitest.config.mts
import { awaitStableState, ML, tplTest } from "@platforma-sdk/test";
import { deepStrictEqual, strictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// These synthetic rows and column specs were checked against the original
// processColumn (all rows) and direct filtered import in 175c78f.
const fixture = (name: string) => readFileSync(resolve(import.meta.dirname, name), "utf8");
const { axesSpec, columns } = JSON.parse(fixture("specs.json"));
const expectedSpecs = Object.fromEntries(
  Object.entries<Record<string, unknown>>(columns).map(([id, spec]) => [id, { ...spec, axesSpec }]),
);
const ids = fixture("all.tsv").split("\n")[0]!.split("\t").slice(1);
const tsv = [
  "variantKey nSeqPeptide aaSeqPeptide aaLengthPeptide ntLengthPeptide readCountSum readFractionMean sampleCount peptideLabel hasTrailingNucleotides hasEarlyStopCodon",
  "k1 nt1 aa1 1 3 10 0.5 2 first false false",
  "k2 nt2 aa2 2 7 5 0.25 1 second true false",
  "k3 nt3 aa3 3 9 3 0.15 1 third false true",
  "k4 nt4 aa4 4 12 2 0.1 1 fourth false false",
]
  .join("\n")
  .replaceAll(" ", "\t");

for (const filtered of [false, true]) {
  tplTest(`properties filtered=${filtered}`, { timeout: 300000 }, async ({ helper, driverKit }) => {
    const result = await helper.renderTemplate(
      false,
      {
        type: "from-file",
        path: resolve(
          import.meta.dirname,
          "../../workflow/dist/tengo/tpl/test.properties.test.plj.gz",
        ),
      },
      ["rows", "specs"],
      (tx) => ({
        tsv: tx.createValue(ML.Pl.JsonObject, JSON.stringify(tsv)),
        filtered: tx.createValue(ML.Pl.JsonObject, JSON.stringify(filtered)),
        ids: tx.createValue(ML.Pl.JsonObject, JSON.stringify(ids)),
      }),
    );
    const specs = await awaitStableState(
      result.computeOutput("specs", (a) => a?.getDataAsJson()),
      240000,
    );
    deepStrictEqual(specs, expectedSpecs);
    const handle = await awaitStableState(
      result.computeOutput("rows", (a, ctx) =>
        a ? driverKit.blobDriver.getOnDemandBlob(a.persist(), ctx).handle : undefined,
      ),
      240000,
    );
    const rows = (await driverKit.blobDriver.getContent(handle!)).toString();
    strictEqual(rows.trimEnd(), fixture(filtered ? "filtered.tsv" : "all.tsv").trimEnd());
  });
}
