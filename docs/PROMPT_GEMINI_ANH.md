# Task: add / replace / delete photos in the memory room (Supabase)

You take over from Claude Code. Claude has stopped editing this repo (AGENTS.md: one tool edits at a time).
Reply to the user in plain Vietnamese. All UI text is Vietnamese.

## Read first

`PROGRESS.md`, `AGENTS.md`, `docs/KE_HOACH_CHU_BONG_ANH.md`, `tools/supabase-gift.sql`, `src/photos.ts`, `src/memory.ts`, `src/gift.ts`, `tools/process-photos.mjs`, `tools/make-gifts.mjs`, `tools/people.mjs`.

## Current state

- Site: Vite + TypeScript + Three.js, static. Gift date 25/12/2026. No edits to the live build from 24/12.
- **Uncommitted work you must keep:** new story text with 7 caption animations (`src/caption.ts`, `src/story.ts`, `src/style.css`, `src/main.ts`), `tools/supabase-gift.sql`, docs. Built and tested, waiting for the user's approval to push.
- `tools/supabase-gift.sql` was tested on a throwaway local Postgres (PGlite). It may or may not have been run on the real project: check first.
- No friends' photos, names or `work/gifts.json` exist yet.

## Hard rules

- No `git push`, merge or destructive command without the user's explicit approval.
- The Supabase project is the user's `Dating_app`, which holds real user data. Create or change only `gift_` objects. Never alter, read the contents of, or delete anything else there.
- The repo and site are public, so the project URL and publishable key become public. Before wiring them in, run `select tablename from pg_tables where schemaname = 'public' and not rowsecurity;`. If it returns any row, stop and show the user.
- Never use, ask for or commit a `service_role` or `secret` key.
- Render data from links or the server with `textContent` and `src` only, never as HTML.
- No friends' photos or keys in Git. Do not add `supabase-js` or other runtime dependencies; use `fetch`.
- Do not run `tools/process-art.mjs`.

## Step 1: database

If you have Supabase MCP access to `Dating_app`, do the RLS check above, then apply `tools/supabase-gift.sql` if `gift_albums` does not exist yet. Otherwise ask the user to do it in the SQL Editor. Get the Project URL and publishable key.

## Step 2: client contract

RPC: `POST <url>/rest/v1/rpc/<name>`, headers `apikey` and `Content-Type: application/json`.

| Function | Parameters | Returns |
|---|---|---|
| `gift_list` | `p_album, p_token` | `[{id, note}]`, oldest first |
| `gift_get` | `p_album, p_token, p_id` | `data` string or null |
| `gift_add` | `p_album, p_token, p_data, p_note` | new uuid |
| `gift_hide` | `p_album, p_token, p_id` | nothing |

- `album` = `gift.a` (16 chars). `K` = the 22-char base64url value of `#k=`.
- AES-128-GCM key = base64url decode of `K`.
- `p_token` = lowercase hex SHA-256 of UTF-8 `"gift-write:" + K`.
- `gift_albums.write_hash` = lowercase hex SHA-256 of UTF-8 `p_token`.
- `data` and `note` = standard base64 of `IV(12) || ciphertext || tag(16)`, additional data `"photo:" + album` and `"note:" + album`.
- `note` plaintext = JSON `{c, w, h}`, caption `c` max 80 chars.
- Server limits: `data` max 700,000 chars, `note` max 600, 12 visible and 60 total rows per album.
- `fetchTwice` (in `gift.ts`) is fine for reads. Do not use it for `gift_add`: a retry would duplicate the photo.

Put the URL, key and calls in a new `src/cloud.ts`.

## Step 3: behaviour

- If URL/key, `#k` and `gift.a` are present and `gift_list` succeeds, cloud photos replace the static album. Otherwise the site behaves exactly as today.
- Both photo dialogs (`line` and `trunk`) get "Thêm ảnh", including when the album is empty and they show Bông's trip pictures. Each real photo gets "Đổi ảnh" and "Xóa". Trip pictures get neither.
- Delete needs a two-tap confirmation inside the page (`window.confirm` is unreliable in Zalo/Messenger).
- Replace: compress first. Below 12 photos, add then hide the old one. At 12, hide then add, and keep the payload for retry.
- Before upload: decode through an `<img>` (keeps EXIF rotation), redraw on a canvas with long side 1200 px (this strips EXIF/GPS), and lower quality until the result fits. iOS Safari cannot encode WebP from a canvas: fall back to JPEG and set the Blob type from the real bytes when displaying.
- After a change, refresh the dialog and the four photos on the fireplace line (`prepare()` is memoised, so reset it).
- Show progress and a readable Vietnamese error. A failed upload must not lose existing photos.

## Step 4: tooling

- Every person needs `key` and `album` even with no photos (today `process-photos.mjs` creates them only for people who have a photo folder).
- New `tools/cloud-albums.mjs`: from `work/gifts.json`, print the `insert into public.gift_albums ... on conflict do nothing;` SQL.
- `make-gifts.mjs`: GitHub Pages has no `g/*.json` (not in Git), so add an option that writes long links `#g=<encodeGift({t,l,a})>&k=<key>`. Keep short `?f=` links for the Netlify build.
- New `.github/workflows/keepalive.yml`: once a day, call one RPC with a dummy album so the free project is not paused. An error response is fine as long as the database was reached.

## Done when

- `npm run build` and `npm run check` pass.
- With a test album on a phone-size viewport (390×844 and 844×390): add, replace, delete, reload, wrong key, no network. No console errors. Ask before removing test rows.
- `docs/NHAT_KY.md` and `PROGRESS.md` updated. Not pushed until the user approves.

If it is not stable by 21/12, ship without the add-photo buttons.
