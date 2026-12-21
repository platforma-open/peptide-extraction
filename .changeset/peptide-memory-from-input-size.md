---
"@platforma-open/milaboratories.peptide-profiling": patch
"@platforma-open/milaboratories.peptide-profiling.workflow": patch
"@platforma-open/milaboratories.peptide-profiling.kind": patch
---

Peptide aggregation, per-sample collapse, per-peptide import with or without filtering and per-sample QC request memory based on input size. Backends without input sizing keep the previous reservations. On supported queues, automatically sized steps, MiTool commands and QC checks retry up to twice after running out of memory, doubling the request each time.
