---
name: release
description: Moves a Keskidi version from dev to preprod then prod, or rolls it back. Use for "release", "publish", "ship the update", "passe en preprod", "mets en prod", "fais la mise à jour", "reviens à la version d'avant".
---

1. Ask Robin to approve the exact step. A yes for `preprod` is not a yes for `prod`.
2. **To `preprod`**: pull request from `dev` to `preprod`. Wait for the full run, then merge (merge commit).
3. **To `prod`**: `VERSION` must be a number never published. Fix = 3rd digit, new feature = 2nd, incompatible saves = 1st. Change it through `dev`.
4. Pull request from `preprod` to `prod`, wait for the checks, merge. Give Robin the link of the run: only he approves.
5. Check the result: the run is green, the tag `vX.Y.Z` exists, the site shows that number.
6. After an emergency (`hotfix/…` to `prod`), open the same fix to `dev` right away.

Rollback: see `docs/releasing.md`.
