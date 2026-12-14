---
"@platforma-open/milaboratories.peptide-profiling": patch
"@platforma-open/milaboratories.peptide-profiling.workflow": patch
"@platforma-open/milaboratories.peptide-profiling.kind": patch
---

Peptide aggregation, the per-sample peptide collapse, the filtered per-peptide table import and the per-sample QC request memory from the size of their input instead of a fixed amount, so large datasets no longer run out of memory in these steps. A step that runs out of memory now retries up to twice, each time with double the memory.
