# Data migration — baseline
Source: main commit cebb699bf9d2b645022f5f413a09e6e8bf9ac53b; legacy words.json and images/.

Audit: 82 entries; IDs 1–82 unique; 81 unique normalized English spellings; orange IDs 6 (fruit) and 24 (color) are distinct. 44 JPEG assets; 43 exact matching paths, 39 unmatched. ID 23 referenced sky-blue.jpg but file was named sky blue.jpg. IDs 45–82 reference absent images.

Draft migration: all original ID, word, transcription and translation values preserved; new categories are proposed editorial classifications, not verified pedagogical labels. Explicit visual union: image, color, number, text. Fruit orange retains its photo; color orange uses a swatch. IDs 62–82 use numeric rendering; IDs 45–61 with no asset use text fallback. ID 23 uses a swatch; its original asset is retained with normalized file name. All 44 original image blobs retained, including currently unused swatches. No new images or dictionary corrections introduced.

Transcriptions are legacy, not validated IPA or a single dialect. Do not silently correct or infer pronunciation. Later editorial task to review translations, spelling variants, pronunciation dialect and asset rights/provenance before public release. Validate unique IDs, allowed categories, discriminated visuals and actual asset paths; compare original fields against the baseline by ID. Schema version changes must be explicit; IDs never renumbered or reused. Do not duplicate content in runtime stores.

## Superseding content decision (2026-12-14)
Owner approved rebuilding the curriculum with 150 independently selected learning units and all-new illustrations. Legacy parity above remains historical evidence, not production content. New immutable string IDs are separate from old numeric IDs. See docs/content/CONTENT_STRATEGY.md. Preserve baseline in pinned Git history, remove legacy images from new deployable payload in Task 001, and do not silently map legacy progress to unrelated IDs.
