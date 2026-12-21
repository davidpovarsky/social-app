# Torah Social · לקוח

<!-- code-atlas-live-sync-20261221 -->
## קטלוג חי לענף הנוכחי (`main`)

- **מאגר:** `davidpovarsky/social-app` · **ענף:** `main` · **בסיס מסונכרן:** `02e6d2065b5b` · **תאריך סנכרון:** `2026-12-21`
- **סה״כ נתיבים במעקב (אחרי ניקיון):** `3,259` · **תיקיות קוד:** `359`
- **קבצי הקטלוג החי:** [תיקיות מימוש](.github/code-atlas/current/MODULES.md) · [עץ מלא](.github/code-atlas/current/TREE.txt) · [מפתח נתיבים](.github/code-atlas/current/paths.tsv) · [הצהרות קוד](.github/code-atlas/current/symbols.tsv)
- **כללי נקיות וראיות:** [`EVIDENCE_ARCHIVE.md`](EVIDENCE_ARCHIVE.md) · [`.github/workflows/evidence-hygiene-guard.yml`](.github/workflows/evidence-hygiene-guard.yml)

### עץ ברמה העליונה (main)

```text
  .buckconfig
  .bundle/  (1)
  .claude/  (2)
  .easignore
  .editorconfig
  .env.example
  .github/  (35)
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
  CODE_ATLAS.md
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
  __e2e__/  (25)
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
  docs/  (15)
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
  scripts/  (20)
  src/  (1714)
  svgo.config.mjs
  tsconfig.check.android.json
  tsconfig.check.ios.json
  tsconfig.check.json
  tsconfig.check.web.json
  tsconfig.json
  web/  (2)
  webpack.config.js
```

### התפלגות נתיבים (main)

| סוג משוער | כמות | דוגמאות |
|---|---:|---|
| מסכים וממשק | 1156 | `__mocks__/@gorhom/bottom-sheet.tsx` · `bskyembed/src/components/container.tsx` |
| משאבים ונכסים | 1147 | `.buckconfig` · `.bundle/config` |
| מימוש | 637 | `.jscodeshift/file/lingui-v5.js` · `.jscodeshift/repo/react-import.js` |
| בדיקות | 88 | `__tests__/lib/async/bundle.test.ts` · `__tests__/lib/email.test.ts` |
| בנייה וכלים | 82 | `.github/ISSUE_TEMPLATE/bug_report.yml` · `.github/ISSUE_TEMPLATE/bug_report_fabric.yml` |
| תיעוד | 61 | `AGENTS.md` · `ASSETS.md` |
| מודלים וחוזים | 53 | `bskyembed/src/types/bsky/index.ts` · `bskyembed/src/types/bsky/profile.ts` |
| שירותים וליבה | 35 | `bskylink/src/cache/safelinkClient.ts` · `bskylink/src/db/migrations/provider.ts` |
<!-- /code-atlas-live-sync-20261221 -->

[תיקיות מימוש](.github/code-atlas/MODULES.md) · [עץ מלא](.github/code-atlas/TREE.txt) · [מפתח נתיבים](.github/code-atlas/paths.tsv) · [הצהרות נבחרות](.github/code-atlas/symbols.tsv)

**בחירת גרסה** · המדריך להלן מתייחס לענף ברירת המחדל `main`. לפני עריכה השוו את ענף העבודה ואת מזהה הגרסה. המפה מתעדת את מבנה הפרויקט ואינה מעניקה הרשאות כתיבה.

**davidpovarsky/social-app** · [עץ הגרסה](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/) · 3,255 נתיבים

`main` · `a384bcc0dcbc93b6276afb1cdb5be4ecde094446`

מקור ההשוואה — [bluesky-social/social-app](https://github.com/bluesky-social/social-app/tree/20343d8505c9f5883cff439bd02dc323e1ea8bb6) · 20343d8505c9f5883cff439bd02dc323e1ea8bb6

## משימה לדוגמה · הצגת ערך בפרופיל

| תפקיד | מקום בעץ | דוגמה או הצהרה | השוואת הדוגמה |
|---|---|---|---|
| שאילתות | [`src/state/queries`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/queries) | [`src/state/queries/feed.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/queries/feed.ts) [InfiniteData](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/queries/feed.ts#L7) | זהה למקור |
| מסך פרופיל | [`src/screens/Profile`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Profile) | [`src/screens/Profile/ErrorState.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Profile/ErrorState.tsx) [ErrorState](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Profile/ErrorState.tsx#L14) | נתיב משותף שהשתנה |
| רכיב חוזר | [`src/components`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/components) | [`src/components/Fill.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/components/Fill.tsx) [Fill](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/components/Fill.tsx#L5) | זהה למקור |
| בדיקות | [`__tests__`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__) | [`__tests__/lib/email.test.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__/lib/email.test.ts)  | זהה למקור |

בדקו אם השדה כבר קיים בלקוח atproto. בדקו מצבי טעינה, שגיאה, נתון חסר וטקסט דו־כיווני.

## איפה משלבים שינוי

| תפקיד | מקום בעץ | דוגמה או הצהרה | השוואת הדוגמה |
|---|---|---|---|
| העדפות | [`src/state/preferences`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/preferences) | [`src/state/preferences/index.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/preferences/index.tsx) [Provider](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/preferences/index.tsx#L29) | זהה למקור |
| מצב חשבון | [`src/state/session`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/session) | [`src/state/session/util.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/session/util.ts) [readLastActiveAccount](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/session/util.ts#L12) | זהה למקור |
| הודעות | [`src/screens/Messages`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Messages) | [`src/screens/Messages/Inbox.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Messages/Inbox.tsx) [InfiniteData](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Messages/Inbox.tsx#L6) | נתיב משותף שהשתנה |
| חיפוש | [`src/screens/Search`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Search) | [`src/screens/Search/utils.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Search/utils.ts) [Params](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Search/utils.ts#L1) | זהה למקור |
| כלי עזר | [`src/lib`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/lib) | [`src/lib/jwt.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/lib/jwt.ts) [isJwtExpired](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/lib/jwt.ts#L12) | זהה למקור |

הטבלה מתארת סדר בדיקה מומלץ. הדוגמאות בתיקיות הן נקודות עיון. התאימו את השינוי למחלקה או לממשק הקיימים לאחר בדיקת הקריאות והבעלות.

## לפני כתיבה ובדיקות

1. בדקו את הענף ואת השינויים המקומיים. קראו את הוראות המאגר והוראות התיקיות החלות על הקובץ. 
2. השוו את שורות היעד למקור ולהיסטוריה. שמרו את קוד המקור ואת החוזים הקיימים. הרחבה מקומית שייכת לשכבת הפורק. נתיב חדש או שונה אינו הוכחת בעלות.
3. ודאו שהקובץ נכלל ביעד, בחבילה או ברישום הנכון. [`package.json`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/package.json) · [`dev-env/package.json`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/dev-env/package.json) · [`bskylink/package.json`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/bskylink/package.json) · [`bskyembed/package.json`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/bskyembed/package.json) · [`bskyogcard/package.json`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/bskyogcard/package.json) · [`modules/react-native-scroll-forwarder/package.json`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/modules/react-native-scroll-forwarder/package.json)
4. התחילו בבדיקה הקרובה לפעולה, שחזרו את המקרה המקורי והוסיפו מקרה גבול. [`__tests__`](https://github.com/davidpovarsky/social-app/tree/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__) · [`bskylink/src/index.test.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/bskylink/src/index.test.ts) · [`__tests__/lib/email.test.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__/lib/email.test.ts) · [`__tests__/lib/errors.test.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__/lib/errors.test.ts) · [`__tests__/lib/images.test.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__/lib/images.test.ts)
5. ודאו שההפרש כולל רק את השינוי שלכם. תעדו גרסה, קבצים ובדיקות בפועל.

```sh
git status --short --branch
git rev-parse HEAD
git log -5 --oneline -- "src/state/queries"
git diff --check
```

## עץ ברמה העליונה

```text
  .bundle/  (1)
  .claude/  (2)
  .github/  (34)
  .husky/  (1)
  .jscodeshift/  (3)
  __e2e__/  (25)
  __mocks__/  (7)
  __tests__/  (11)
  assets/  (664)
  bskyembed/  (47)
  bskylink/  (44)
  bskyogcard/  (30)
  bskyweb/  (78)
  code-signing/  (1)
  dev-env/  (10)
  docs/  (15)
  jest/  (1)
  lexicons/  (300)
  licenses/  (1)
  lint-rules/  (7)
  modules/  (135)
  package.json
  patches/  (28)
  plugins/  (29)
  scripts/  (20)
  src/  (1714)
  web/  (2)
```

## אינדקס לפי שמות ונתיבים

| סוג משוער | כמות | דוגמאות |
|---|---:|---|
| בנייה וכלים | 105 | [`crowdin.yml`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/crowdin.yml) · [`package.json`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/package.json) |
| מימוש נוסף | 396 | [`src/lib/jwt.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/lib/jwt.ts) · [`src/lib/demo.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/lib/demo.ts) |
| בדיקות | 96 | [`__tests__/lib/email.test.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__/lib/email.test.ts) · [`__tests__/lib/errors.test.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__tests__/lib/errors.test.ts) |
| שירותים וגישור | 37 | [`__e2e__/setupServer.js`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/__e2e__/setupServer.js) · [`dev-env/mock-server.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/dev-env/mock-server.ts) |
| מסכים ותצוגה | 408 | [`src/components/GlassView.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/components/GlassView.tsx) · [`src/screens/Search/utils.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/screens/Search/utils.ts) |
| רכיבי ממשק | 491 | [`src/components/Fill.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/components/Fill.tsx) · [`src/components/Grid.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/components/Grid.tsx) |
| מודלים וחוזים | 66 | [`src/state/session/types.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/session/types.ts) · [`src/types/utils.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/types/utils.ts) |
| מצב ובקרים | 218 | [`src/state/queries/feed.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/queries/feed.ts) · [`src/state/queries/like.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/state/queries/like.ts) |
| אחסון ונתונים | 18 | [`src/storage/index.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/storage/index.ts) · [`src/lib/persisted-query-storage.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/lib/persisted-query-storage.ts) |
| ניווט ופעולות | 20 | [`src/routes.ts`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/routes.ts) · [`src/Navigation.tsx`](https://github.com/davidpovarsky/social-app/blob/a384bcc0dcbc93b6276afb1cdb5be4ecde094446/src/Navigation.tsx) |

העץ משקף את גרסת המקור שלפני הוספת המדריך. הסיווג האוטומטי הוא כלי איתור. סימוני ההצהרות נלקחו מסריקה טקסטואלית של קובצי מפתח לפי מזהה Git. היקף הבדיקות במדריך הוא המלצה בלבד.
