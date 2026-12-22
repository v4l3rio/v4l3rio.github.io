# Verification, 22 December 2026: project pages and paper CV

- Paddly and Telemetria pages (`public/paddly`, `public/telemetria`, Italian copies under `public/it`), linked from the stories on the home page and from the PDF.
- PDF restyled: striped band behind the name, highlighted section titles and technologies, three pages in both languages (this replaces the two-page layout described below). Personal projects link only to their own page. Every page was rendered and inspected, and the extracted text reads in order.
- `patches/@react-pdf__textkit.patch` makes left-aligned lines fill like in a browser instead of squeezing the spaces.
- `pnpm exec playwright test`: 62 passed. Two timing fixes in the tests: the story card and the archive panel are measured only once they have stopped moving.

# Verification, 15 December 2026: side projects stories

- Added `sideProjects` (heading, intro, viewer labels, PDF heading, items) to both JSON files and the zod schema. `scripts/validate-content.mjs` now also checks that item ids are unique and that every icon, slide image and project page file exists in `public/`.
- Section between hero and `#experience`: rings are plain links in the prerendered HTML (tested with JavaScript disabled, both languages); with JavaScript a plain click opens the viewer, cmd/ctrl click keeps the link (tested). Seen state is read from localStorage after mount: server HTML and first client render are identical, no hydration warning in the production build.
- Viewer: phone full screen, desktop 9:16 card with previous/next-project buttons; tap zones (left third back, rest forward), hold to pause with chrome hiding after 450ms, pause/play button, keyboard (arrows, Shift+arrows, PageUp/PageDown, Space, Esc), focus trap, focus returned to the ring, live region "Name, slide x of y", page inert and scroll locked while open, auto-pause when the tab is hidden, next image decoded ahead. Swipe between projects is a 3D cube written straight to `transform` from the pointer (no React state per move), released with the finger's velocity as a spring seed; swipe down tracks 1:1 with the backdrop and card scale derived from the same value; both can be caught mid-flight.
- Playwright (`tests/stories.spec.ts`, both languages): rings render and link without JS, section order, open/next/previous/Escape/focus return/seen persistence, project switching by keyboard and by the side buttons, CTA href and the paddly.it link on the last slide, pause freezes the bar, no new axe violations with the viewer open at 375 and 1440px, reduced motion (no auto-advance, no pause control, no rotation), auto-advance, swipe down 1:1 then close, modified click keeps the link.
- Final run: `pnpm exec playwright test` all green (existing 28 tests plus the new ones). `tsc --noEmit` clean. Axe on the page with the new section: no violations in either theme at 320/375/768/1440 (existing layout test covers it, including 44px targets and no overflow).
- PDF: new "Personal projects" / "Progetti personali" block after the university projects, name + full clickable URL + one-sentence summary per item. Both PDFs stay at 2 pages (were 2) after tightening body line height 12.6 to 11.7pt, page padding 32 to 24pt, section spacing and item gaps; rendered with pdfjs and inspected, the two URLs are real link annotations.
- Screenshots: `.work/stories/final/` (section at 320/375/768/1440, both languages and themes; viewer phone and desktop; cube mid-drag; both PDFs).
- Not verified: real touch hardware and Safari (3D cube, `backdrop-filter`, `inert`); the browser Back button does not close the viewer (not implemented); axe was run on the static states, not mid-gesture.

# Verification, 2 October 2026

## Archive hover correction, 16 October 2026

- Removed the header hover fill so the archive remains one continuous panel surface, open or closed, in both themes. Keyboard focus and disclosure behavior are preserved.
- `pnpm build` passes. All eight layout/accessibility checks pass across both languages, both themes and 320, 375, 768 and 1440px. A direct pointer-hover check confirms identical paint before/after hover for the open/closed panel in both themes; the current light-mode screenshot was visually inspected.

## Profile and UI refinement, 16 October 2026

- Updated both introductions: a more natural opening, current Google Cloud work without the employer name, and graduation explicitly dated 2025. CV HTML, portfolio copy and prerendered text agree.
- Split the website toolkit into everyday work and other technologies used in projects and earlier roles. The user confirmed Kotlin, Scala, Angular, gRPC, RabbitMQ, PostgreSQL, Akka, TensorFlow and PyTorch; Angular moved out of the everyday group.
- Replaced the pink open archive with a neutral theme-aware surface, plain chevron, subtle hover and inset keyboard focus. The hover background does not interpolate across themes, preserving contrast during immediate switches.
- Added regression coverage for the same surface before/after opening, no background image, clearance below the header and the inset keyboard focus indicator. Existing accessibility checks still cover closed and expanded states in both themes.
- Inspected current desktop toolkit and open archive screenshots in light/dark mode, including the narrow dark layout. Both PDF languages remain two A4 pages with all 55 text blocks, 12 links, embedded fonts and tagged structure; all four rendered pages passed visual and geometry checks.
- Current PDF hashes, identical in the local output, repository and production build: English `b9694d4dd24f5f44dfb061077449ab258437960770e5fa2ec28ee1048a05992d`; Italian `07d842e4609ef19d24e8522e6c586f2b1298019b5d4f7a022538e526bbe913d7`.
- Final validation: `pnpm build` and all 12 Playwright tests pass, including the new archive regressions, both languages/themes, mobile layouts, accessibility, keyboard actions, PDF downloads, no-JavaScript content, zoom and reduced motion. Only the pre-existing bundle-size warning remains.

## Personal profile update, 16 October 2026

- Replaced the Italian introduction with the user-approved presentation, including cooking, video games and spending time with others; updated the English translation to match.
- Regenerated both downloadable PDFs from the CV HTML sources. Each retains two A4 pages, all 55 text blocks, 12 links, embedded fonts and tagged structure. All four pages were rendered with Poppler and visually reviewed; geometry checks found no overlapping words or content outside the page.
- Local approved PDFs, repository copies and production downloads are byte-identical. SHA-256: English `c142a92069acd18ea0960ba22cf96fc12fc52fbbd99280c7d3f8cd8dfc64a3fe`; Italian `e2944d1d05b4a9009c8a63f3c8223cbcd2b945b6b4ae1bcba47329f72b68b456`.
- The initial browser run exposed pre-existing horizontal overflow in the English About section at 320 and 375px, reproduced with the previous introduction. The grade text now wraps on mobile instead of forcing the grid wider than the viewport.
- Final `pnpm test`: all 12 tests pass after the correction. Coverage includes both languages and themes at 320, 375, 768 and 1440px, accessibility, expanded archive spacing, navigation, downloads, keyboard controls, no-JavaScript content, zoom and reduced motion. The production build passes with the existing bundle-size warning.

## CV alignment, 3 October 2026

- `pnpm build` passes: TypeScript, production assets and prerendered English/Italian HTML. The existing bundle-size warning remains.
- Both prerendered summaries exactly match the approved CV HTML. Each toolkit contains six labelled definitions separating language, frameworks/libraries/SDKs, Google Cloud services, tools, development practices and architectures.
- Angular is explicitly previous experience. No DDD, TDD, Terraform, named container engine or generic Google AI skill was added. The English education record explains the original 110/110 cum laude grade without fabricating a GPA.
- Static checks confirm that every section anchor has a destination, all four selected projects remain, and all three CV download actions point to the two existing PDF files in the production build.
- The approved PDFs, repository copies and built downloads are byte-identical. SHA-256: English `e5ddc84248b281e4a325c875e62c762bb864cac32bb7ef661839d6f42569892e`; Italian `c98a5cfa9c946dc02de5bd5628f7e2e87b6dcb311b20b9942dfa463199e40f74`.
- Typography, CSS, controls and the established responsive rules were not changed. No browser sessions or browser tests were launched. Static/build checks do not establish the visual layout of the longer text in either theme or viewport.

## Completed checks

- `pnpm build` passes after the archive spacing correction: TypeScript, production assets and prerendered English/Italian HTML.
- The staged application files pass `git diff --cached --check`. Archived HTML and original font licenses retain their existing whitespace and line endings.
- The earlier browser run recorded 12 passing tests, no skipped tests and no failures in `.qa/results.json` (start: 09:36 UTC). It covered both languages and themes at 320, 375, 768 and 1440px, accessibility, keyboard controls, navigation, disclosures, local PDF downloads, no-JavaScript content, zoom and reduced motion.
- The earlier click-through exercised the skip link, section anchors, project CTA, three CV download actions, archive Enter/Space, theme toggle and persistence, mobile-menu Escape/destination closure, home link, language link, email action and 14 external destinations per language.
- External-link checks used controlled responses to verify click behavior and destination addresses. They did not establish availability of third-party services.
- The open archive's foreground `#14171B` on `#F0A4CC` has a calculated contrast ratio of 9.32:1 in both themes.
- Generated files, browser artifacts and dependencies are ignored. A source scan found no private-key blocks or common GitHub/Google API token formats.

## Archive correction

The later correction restores shared 20 to 32px horizontal insets, keeps separators inside the rounded panel and replaces the illustration-width column with a text column of at least 220px. Below 761px the introduction sits above the project list. Content and links inherit the open panel's foreground color instead of dark-theme muted text.

The test source now checks the expanded archive's insets, column width, stacking, bottom clearance, overflow and accessibility in every language/theme/width combination. These new assertions have been typechecked but have not been run in a browser. The earlier 12-test result does not verify this final correction. No further browser sessions were launched after the request to stop them; the final visual check remains outstanding.

## Build warning

Vite reports a main JavaScript chunk above 500kB before compression. The build succeeds. No loading-performance or Lighthouse score is claimed.

## JSON content and dynamic CV — 31 October 2026

- Canonical content moved to `public/content/cv-it.json` and `public/content/cv-en.json`, prefilled from the existing website. User-facing text, personal details, labels, metadata, profile paragraphs, experience, skills, projects, archive, credentials and PDF headings are editable there.
- Added an Italian editing/publishing guide and a generated JSON schema. Build validation reports the invalid file/field before deployment.
- Website refreshes its language JSON after hydration; each PDF download fetches the chosen language again. The renderer is loaded on demand and creates a local Blob download. No external PDF service is used.
- The same renderer generates direct-link/no-JavaScript PDFs during each build. Removed manually maintained PDF binaries from the source tree.
- Full build/typecheck passed. All 16 browser tests passed, including both languages, both themes, 320/375/768/1440px, accessibility, keyboard controls, language switch, downloads, no-JavaScript pages, zoom and reduced motion.
- New browser tests modify the JSON response without rebuilding, then extract downloaded PDF text and verify the changed profile, a newly added job and a newly added skill. Confirmed Blob downloads, independent language downloads, 35 extra profile paragraphs spanning additional PDF pages, and clear errors for invalid JSON.
- Current generated PDFs each contain two A4 pages. All profile, skill, experience and project text was checked against the JSON with pdfplumber; geometric checks found no clipped or overlapping words. Both PDFs were rendered and all four pages inspected.
- React review: PDF renderer deferred to dynamic import, independent JSON/renderer loading in parallel, validated fetches, effect cleanup guards, no hooks inside conditionals, native links retained for no-JavaScript downloads, busy/error feedback, object URLs revoked after downloads, and locally hosted embedded PDF fonts with the included license.
