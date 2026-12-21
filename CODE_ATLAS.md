# social-app · מפת קוד וקטלוג מאגר

<!-- code-atlas-live-sync-20261221 -->
## קטלוג חי לענף הנוכחי (`codex/torah-social-upstream-sync-20261110`)

- **מאגר:** `davidpovarsky/social-app` · **ענף:** `codex/torah-social-upstream-sync-20261110` · **בסיס מסונכרן:** `d486736a2665` · **תאריך סנכרון:** `2026-12-21`
- **סה״כ נתיבים במעקב (אחרי ניקיון):** `5,464` · **תיקיות קוד:** `448`
- **קבצי הקטלוג החי:** [תיקיות מימוש](.github/code-atlas/current/MODULES.md) · [עץ מלא](.github/code-atlas/current/TREE.txt) · [מפתח נתיבים](.github/code-atlas/current/paths.tsv) · [הצהרות קוד](.github/code-atlas/current/symbols.tsv)
- **כללי נקיות וראיות:** [`EVIDENCE_ARCHIVE.md`](EVIDENCE_ARCHIVE.md) · [`.github/workflows/evidence-hygiene-guard.yml`](.github/workflows/evidence-hygiene-guard.yml)

### עץ ברמה העליונה (codex/torah-social-upstream-sync-20261110)

```text
  .buckconfig
  .bundle/  (1)
  .claude/  (2)
  .easignore
  .editorconfig
  .eloqnt/  (1)
  .env.e2e
  .env.example
  .fingerprintignore
  .github/  (50)
  .gitignore
  .husky/  (1)
  .jscodeshift/  (3)
  .nvmrc
  .oxlintrc.json
  .prettierignore
  .ruby-version
  .watchmanconfig
  AGENTS.md
  ASSETS.md
  CLAUDE.md
  Dockerfile
  Dockerfile.bskylink
  Dockerfile.bskyogcard
  Dockerfile.embedr
  Dockerfile.torah-runtime
  EVIDENCE_ARCHIVE.md
  Gemfile
  LICENSE
  NOTICE.md
  PROJECT_BOARD.md
  README.md
  __e2e__/  (47)
  __mocks__/  (7)
  __tests__/  (12)
  app.config.js
  assets/  (2053)
  babel.config.js
  bskyembed/  (44)
  bskylink/  (62)
  bskyogcard/  (35)
  bskyweb/  (91)
  code-signing/  (1)
  crowdin.yml
  dev-env/  (11)
  docs/  (17)
  eas.json
  fingerprint.config.js
  google-services.json.example
  index.ts
  index.web.ts
  jest/  (2)
  lexicons/  (341)
  lexicons.json
  licenses/  (1)
  lingui.config.ts
  lint-rules/  (7)
  metro.config.ts
  modules/  (181)
  oxlint-suppressions.json
  package.json
  paseo.json
  patches/  (60)
  plugins/  (42)
  pnpm-lock.yaml
  pnpm-workspace.yaml
  prettier.config.ts
  public/  (1)
  render.yaml
  scripts/  (55)
  src/  (2286)
  svgo.config.mjs
  tsconfig.check.android.json
  tsconfig.check.ios.json
  tsconfig.check.json
  tsconfig.check.web.json
  tsconfig.json
```

### התפלגות נתיבים (codex/torah-social-upstream-sync-20261110)

| סוג משוער | כמות | דוגמאות |
|---|---:|---|
| משאבים ונכסים | 2323 | `.buckconfig` · `.bundle/config` |
| מסכים וממשק | 1752 | `__mocks__/@gorhom/bottom-sheet.tsx` · `assets/icons/ui/Accessibility_Stroke2_Corner2_Rounded.svg` |
| מימוש | 809 | `.eloqnt/config.ts` · `.jscodeshift/file/lingui-v5.js` |
| בדיקות | 258 | `__tests__/lib/async/bundle.test.ts` · `__tests__/lib/email.test.ts` |
| בנייה וכלים | 128 | `.github/ISSUE_TEMPLATE/bug_report.yml` · `.github/ISSUE_TEMPLATE/bug_report_fabric.yml` |
| תיעוד | 91 | `AGENTS.md` · `ASSETS.md` |
| מודלים וחוזים | 58 | `bskylink/src/db/schema.ts` · `bskyogcard/src/types/bsky/index.ts` |
| שירותים וליבה | 45 | `Dockerfile.torah-runtime` · `bskylink/src/cache/safelinkClient.ts` |
<!-- /code-atlas-live-sync-20261221 -->

## לפני כתיבה ובדיקות

1. בדקו את הענף ואת השינויים המקומיים (`git status --short --branch` ו־`git rev-parse HEAD`).
2. קראו את `AGENTS.md` / `CLAUDE.md` ואת `EVIDENCE_ARCHIVE.md` לפני הוספת קבצים.
3. שמרו על הפרדת Upstream/Downstream; אל תשמרו ראיות, לוגים או `.xcresult` בתוך המאגר (שמרו תחת `/mnt/development/projects/agent-evidence/social-app/` או `.reports/`).
4. ודאו שכל קובץ קוד חדש רשום ב־`Package.swift` / `.xcodeproj` / מניפסט הבנייה המתאים.
