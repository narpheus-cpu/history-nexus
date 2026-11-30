# History Nexus maintenance

- Read WORK_HANDOFF.md and README.md before editing. WORK_HANDOFF.md is the current technical handoff.
- Preserve existing functionality, UI conventions, local files, storage keys, data schema and user prompt templates. Do not clear storage or silently replace user data. Keep backup originals when migrating.
- Keep public baseline data separate from browser-local patches. Never publish local data automatically. Never store credentials in code, logs, exports, backups or Git history.
- Do not invent historical records, sources or evidence. Keep source locations and alternative interpretations.
- For each change, run `node tests/check.mjs`, `node tests/import.mjs` and `node tests/files.mjs`, then relevant browser regression checks. Use the existing smoke test where Playwright is available. Document what was actually verified and any limits.
- File selection/rename source lives in files.js and is embedded by `node scripts/build-files.mjs`. Rebuild index.html after source changes; preserve its standalone offline operation. Public file_catalog metadata and local shelf records retain original patches. Never infer lost legacy upload filenames or include local shelf data in public uploads.
- Keep the common header JSON dropdown and Settings tabs consistent in both modes. Manage uploads/downloads/renames/deletes in Settings; update dropdown names immediately. Keep the full local backup callout visible above every settings tab.
- Before deleting public registrations, verify the catalog reconstructs the aggregate and rebuild from remaining originals. Reject broken dependencies and untracked-data loss. Retain shared IDs contributed by other files; accept a deliberately empty catalog/public dataset.
- Ruler files live in optional shelf.rulers entries, preserving version=1 and old backup compatibility. Validate ruler files and active combinations before writes. Public ruler data remains separate at data/rulers.json. Never resurrect embedded samples after an intentional valid empty public ruler dataset.
- A matching concept title with a different ID is a candidate warning, not proof of identity. Preserve both IDs and their relations; never automatically conflate them. Same-ID core conflicts and invalid references must remain blocked.
- Keep WORK_HANDOFF.md updated with changes, observed errors, checks, deployment state and remaining work. Record a problem as unresolved until verified fixed.
- Preserve the existing geography/time layout and semantic zoom. Future layout work must address stable west-to-east hierarchical regions, density-based lane widths/time scale, explicit scale changes, zoom-dependent detail and node collision avoidance.
- GitHub: narpheus-cpu/history-nexus, branch main. GitHub Pages serves the repository root. Publish only reviewed project files; preserve unrelated remote changes and use a branch-head lease for updates.
