# Evidence archive

This repository holds product code, tests and real documentation only.
Agent evidence, validation captures, QA run outputs and logs are stored outside the code repository.

| | |
|---|---|
| Offload date | 2026-12-15 |
| Branch | `recovery/torah-social-20261212-4e3ffb32` |
| Last commit that still contained the offloaded files | `dc65c4cf04141ab1e71a6ed8ddbfe46d6951e183` |
| Files offloaded | 1 (13,232 bytes) |
| Server archive | `/mnt/development/projects/agent-evidence/repo-offload-20261215/social-app/recovery__torah-social-20261212-4e3ffb32/evidence.tar.zst` |
| Archive SHA256 | `84664b699c3a637700af322656ad12658501319b5e80c044049d00d6205dea21` |
| Manifest | `/mnt/development/projects/agent-evidence/repo-offload-20261215/social-app/recovery__torah-social-20261212-4e3ffb32/MANIFEST.tsv` |

Restore a file: `git checkout dc65c4cf04141ab1e71a6ed8ddbfe46d6951e183 -- <path>` (history is unchanged), or extract the archive.

Files that are referenced by code, scripts, CI workflows, Xcode/SPM manifests or agent instructions,
team docs (`ai-team`), license/provenance files, top-level guides and every path that exists in the
upstream project were kept in place.

New evidence and logs: write them to `/mnt/development/projects/agent-evidence/<repo>/` or to the
untracked `.reports/` folder of your worktree, and reference them from Asana by path and SHA256.
`.gitignore` and `.github/workflows/evidence-hygiene-guard.yml` enforce this.

`CODE_ATLAS.md` maps describe their recorded reference versions; offloaded evidence paths listed there
are available at the commit above.

<!-- hygiene-guard-v2-20261221 -->
Guard upgraded on `2026-12-21`: `.github/workflows/evidence-hygiene-guard.yml` now enforces cleanliness on both `pull_request` and `push` (blocking new evidence/logs, `* (2).*` duplicates, and new top-level case collisions).
