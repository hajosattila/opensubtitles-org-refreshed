# Project State

## Remote checkpoint and verification

- Workflow: 1.2.1; remote ref: `refs/heads/main`. This documentation migration does not change implementation or acceptance status. Existing branch-specific status and pending work remain authoritative. Resume an explicit EXIT handoff on its recorded branch; defaults apply only to fresh tasks. Do not treat the latest tip alone as proof of a prior EXIT checkpoint.

- Repository: `hajosattila/opensubtitles-org-refreshed`; checkpoint branch: `main`.
- Verified pre-state-update checkpoint: `2837715d0b6b9f8df790c5b995e5d450f5d53531`. Verify live ref and ancestry before resuming; the subsequent state-only commit extends this checkpoint.
- Application version verified in the pre-migration remote source: `1.11.3`. No application changes, version bump, release, or acceptance decision are part of this migration.
- Existing acceptance, pending work, and historical checks remain as documented below. This migration verifies repository metadata and documentation diffs only; no new application runtime, build, external sync, or deployment validation was performed.

OpenSubtitles.org Refreshed is a working browser userscript for the legacy site, with a Hungarian UI focus. This state describes `main`, the sole branch present on the remote when documented. It serves userscript **1.11.3** through the raw-file install and update URLs. No testing branch or pending testing release was found.

## Code Map

| Area | Where to start |
| --- | --- |
| Route detection, requests and rendering | `opensubtitles.user.js`, a self-contained JavaScript and CSS file |
| Film and episode cards, title and date formatting | `addCard`, `loadFileDetails` |
| File metadata, release names and discussions | `readReleaseInfo`, `appendPanelActions`, `requestDiscussion` |
| Posters and loading | `loadPoster`, `seriesPoster`, `imdbSuggestions`, viewport queue |
| Homepage, search and forms | `styleHome`, `centerHeader`, `styleSearchFilters`, `styleUpload`, `styleRequests` |
| Installation and screenshots | [README.md](README.md), `images/` and `images/previews/` |

## Implemented and Accepted

- Preserve the classic visual palette while reorganizing the existing site markup. The homepage, poster results, compact film view, autocomplete, advanced filters, upload and subtitle request views are enhanced. Existing forms and site actions remain the backend.
- Result cards retain native downloads and provide expandable file details and discussions. Release compatibility, FPS and file metadata are visible on the cards.
- Cards show a date without a time before **Letöltés**. Where an episode code is available, the title and year remain in the title link, followed by a plain-text suffix such as `- S01E01`. The current title-link behavior downloads the subtitle.
- Posters use IMDb suggestions with an in-page cache. Poster and detail loading is driven by proximity to the viewport, with a bounded queue for result cards.

## Verification and Limitations

- The episode suffix and date layout were checked in Chromium against saved result markup. Earlier changes used saved homepage, film, results and form pages. There is no committed test suite, build pipeline or CI workflow.
- Live checks may be limited by Cloudflare or require a signed-in session. The request-form layout was checked with representative markup, and previous form checks did not submit real uploads or requests.
- Rendering relies on legacy site markup and availability of external poster data. Episode codes depend on recognizable release or file names.

## Pending and Next

- No implementation change or release handoff is pending. For the next requested change, start with the matching function above and validate the affected view with available HTML or a live browser session.
- Use [AGENTS.md](AGENTS.md) for branch, validation and release rules.
