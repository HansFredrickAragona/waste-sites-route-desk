# Confirmed driver sites implementation plan

**Superseded scope:** Owner's later correction requires preserving every original stop slot and only overlaying uniquely matched pin identities. Barangay/day assignment or whole-barangay reference expansion is prohibited. Final implementation and v8 follow this correction; see newest NEXT_STEPS/PROJECT_HANDOFF sections. Historical steps below describe the initial draft, not the final assignment policy.

**Goal:** Use all 50 confirmed barangays from the November 26 review in a separate v7 driver schedule, including Irisan with a re-verification note.

**Architecture:** A standard-library Python generator copies v6 driver/day assignments and replaces confirmed-barangay site lists only with reviewed pins that can be assigned by barangay and pickup day. Multiple matching assignments require a unique original-coordinate match; otherwise the pin stays pending. Keep complete reviewed geometry and schedules in an update attachment, preserve original area sites in `previous_sites`, and expose pending assignments in a focused app component. No inferred drivers or coordinates. No changes to v3–v6 or the review input.

**Tech stack:** Existing React/Vite app and Python standard library. No dependencies.

**Scope ruling:** Owner requested proceeding with all 50 after the proposed v7 approach. Preserve existing browser versions and drafts; offer the update through Add JSON rather than reserve a new bundled version ID that could collide with existing uploaded v7 work. Generate canonical v7 and an audit only, with no private data copied into public assets.

- [x] Write a small synthetic regression for unique assignment, split routes, conflicts, Everyday, removed pins and input preservation; verify it fails before implementation.
- [x] Implement generator with explicit input/output paths and an audit; run it against the November 26 file without overwriting originals.
- [x] Preserve update attachment through import, edits and export; show confirmed scope, Irisan warning and pending assignment details in a focused component.
- [x] Run generator regression, schedule import/export regression and production build. Review diff and record browser verification limitations.
- [x] Update schedule README, NEXT_STEPS and PROJECT_HANDOFF. No commit, push or deployment.

Verification: two Python regression tests and Node attachment/schedule-model checks passed. Full dataset snapshots match all 50 confirmed barangays; reversing the site-list replacements exactly reproduces v6. Build passed with existing >500 kB advisory. Browser flows remain unverified. No changes to Barangay app; its schedule regression suite was not run for this separate-app change.
