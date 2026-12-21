# social-app · מפת קוד וקטלוג מאגר

<!-- code-atlas-live-sync-20261221 -->
## קטלוג חי לענף הנוכחי (`codex/torah-social-rtl-docked-reader-20261106`)

- **מאגר:** `davidpovarsky/social-app` · **ענף:** `codex/torah-social-rtl-docked-reader-20261106` · **בסיס מסונכרן:** `f73a0f85ee42` · **תאריך סנכרון:** `2026-12-21`
- **סה״כ נתיבים במעקב (אחרי ניקיון):** `3,312` · **תיקיות קוד:** `368`
- **קבצי הקטלוג החי:** [תיקיות מימוש](.github/code-atlas/current/MODULES.md) · [עץ מלא](.github/code-atlas/current/TREE.txt) · [מפתח נתיבים](.github/code-atlas/current/paths.tsv) · [הצהרות קוד](.github/code-atlas/current/symbols.tsv)
- **כללי נקיות וראיות:** [`EVIDENCE_ARCHIVE.md`](EVIDENCE_ARCHIVE.md) · [`.github/workflows/evidence-hygiene-guard.yml`](.github/workflows/evidence-hygiene-guard.yml)

### עץ ברמה העליונה (codex/torah-social-rtl-docked-reader-20261106)

```text
  .buckconfig
  .bundle/  (1)
  .claude/  (2)
  .easignore
  .editorconfig
  .env.example
  .github/  (37)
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
  EVIDENCE_ARCHIVE.md
  Gemfile
  LICENSE
  Makefile
  NOTICE.md
  PROJECT_BOARD.md
  README.md
  __e2e__/  (37)
  __mocks__/  (7)
  __tests__/  (11)
  app.config.js
  assets/  (664)
  babel.config.js
  bskyembed/  (47)
  bskylink/  (44)
  bskyogcard/  (30)
  bskyweb/  (78)
  code-signing/  (1)
  conductor.json
  crowdin.yml
  dev-env/  (10)
  docs/  (16)
  eas.json
  google-services.json.example
  index.ts
  index.web.ts
  jest/  (1)
  lexicons/  (300)
  lexicons.json
  licenses/  (1)
  lingui.config.ts
  lint-rules/  (7)
  metro.config.ts
  modules/  (135)
  oxlint-suppressions.json
  package.json
  patches/  (28)
  plugins/  (29)
  pnpm-lock.yaml
  pnpm-workspace.yaml
  prettier.config.ts
  render.yaml
  scripts/  (31)
  src/  (1741)
  svgo.config.mjs
  tsconfig.check.android.json
  tsconfig.check.ios.json
  tsconfig.check.json
  tsconfig.check.web.json
  tsconfig.json
  web/  (2)
  webpack.config.js
```

### התפלגות נתיבים (codex/torah-social-rtl-docked-reader-20261106)

| סוג משוער | כמות | דוגמאות |
|---|---:|---|
| מסכים וממשק | 1156 | `__mocks__/@gorhom/bottom-sheet.tsx` · `bskyembed/src/components/container.tsx` |
| משאבים ונכסים | 1148 | `.buckconfig` · `.bundle/config` |
| מימוש | 662 | `.jscodeshift/file/lingui-v5.js` · `.jscodeshift/repo/react-import.js` |
| בנייה וכלים | 97 | `.github/ISSUE_TEMPLATE/bug_report.yml` · `.github/ISSUE_TEMPLATE/bug_report_fabric.yml` |
| בדיקות | 94 | `__tests__/lib/async/bundle.test.ts` · `__tests__/lib/email.test.ts` |
| תיעוד | 63 | `AGENTS.md` · `ASSETS.md` |
| מודלים וחוזים | 55 | `bskyembed/src/types/bsky/index.ts` · `bskyembed/src/types/bsky/profile.ts` |
| שירותים וליבה | 37 | `bskylink/src/cache/safelinkClient.ts` · `bskylink/src/db/migrations/provider.ts` |
<!-- /code-atlas-live-sync-20261221 -->

## לפני כתיבה ובדיקות

1. בדקו את הענף ואת השינויים המקומיים (`git status --short --branch` ו־`git rev-parse HEAD`).
2. קראו את `AGENTS.md` / `CLAUDE.md` ואת `EVIDENCE_ARCHIVE.md` לפני הוספת קבצים.
3. שמרו על הפרדת Upstream/Downstream; אל תשמרו ראיות, לוגים או `.xcresult` בתוך המאגר (שמרו תחת `/mnt/development/projects/agent-evidence/social-app/` או `.reports/`).
4. ודאו שכל קובץ קוד חדש רשום ב־`Package.swift` / `.xcodeproj` / מניפסט הבנייה המתאים.
