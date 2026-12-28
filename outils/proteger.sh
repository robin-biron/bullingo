#!/bin/bash
# Règle le dépôt GitHub une fois pour toutes : bash outils/proteger.sh   (demande la commande « gh », connectée)
# - dev, preprod et prod ne changent que par une proposition dont tous les tests passent ; pas d'écrasement ni de suppression
# - la prod attend ton accord ; les étiquettes de version ne peuvent plus bouger
# À lancer une fois le dépôt public : ces protections sont payantes sur un dépôt privé.
set -euo pipefail
D=$(gh repo view --json nameWithOwner -q .nameWithOwner); MOI=$(gh api user -q .id)
gh repo edit "$D" --default-branch dev --delete-branch-on-merge=false --enable-squash-merge=false --enable-rebase-merge=false --enable-merge-commit
regle() { # nom, règles
  ID=$(gh api "repos/$D/rulesets" -q ".[]|select(.name==\"$1\").id")
  printf '%s' "$2" | gh api -X "$([ -n "$ID" ] && echo PUT || echo POST)" "repos/$D/rulesets${ID:+/$ID}" --input - -q .name
}
commun='{"type":"deletion"},{"type":"non_fast_forward"},{"type":"pull_request","parameters":{"required_approving_review_count":0,"dismiss_stale_reviews_on_push":true,"require_code_owner_review":false,"require_last_push_approval":false,"required_review_thread_resolution":false,"allowed_merge_methods":["merge"]}}'
branche() { # nom, branches, contrôles obligatoires
  regle "$1" "{\"name\":\"$1\",\"target\":\"branch\",\"enforcement\":\"active\",\"conditions\":{\"ref_name\":{\"include\":[$2],\"exclude\":[]}},\"rules\":[$commun,{\"type\":\"required_status_checks\",\"parameters\":{\"strict_required_status_checks_policy\":false,\"required_status_checks\":[$3]}}]}"
}
branche dev '"refs/heads/dev"' '{"context":"Tests"}'
branche preprod-et-prod '"refs/heads/preprod","refs/heads/prod"' '{"context":"Chemin respecté"},{"context":"Tests"},{"context":"Parcours complet"}'
regle versions '{"name":"versions","target":"tag","enforcement":"active","conditions":{"ref_name":{"include":["refs/tags/v*"],"exclude":[]}},"rules":[{"type":"deletion"},{"type":"update"}]}'
regle voix '{"name":"voix","target":"branch","enforcement":"active","conditions":{"ref_name":{"include":["refs/heads/voix-*"],"exclude":[]}},"rules":[{"type":"deletion"},{"type":"non_fast_forward"},{"type":"update"}]}'
env_() { # nom, branche autorisée, relecteur
  printf '{"wait_timer":0,"reviewers":%s,"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' "$3" | gh api -X PUT "repos/$D/environments/$1" --input - -q .name
  gh api -X POST "repos/$D/environments/$1/deployment-branch-policies" -f name="$2" >/dev/null 2>&1 || true
}
env_ dev dev '[]'; env_ preprod preprod '[]'
env_ prod prod "[{\"type\":\"User\",\"id\":$MOI}]"
env_ publication prod '[]'
gh api -X PUT "repos/$D/environments/github-pages" >/dev/null
gh api -X POST "repos/$D/environments/github-pages/deployment-branch-policies" -f name=prod >/dev/null 2>&1 || true
gh api -X PATCH "repos/$D" --input - >/dev/null <<< '{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"}}}'
gh api -X POST "repos/$D/pages" -f build_type=workflow >/dev/null 2>&1 || true
gh api -X PUT "repos/$D/actions/permissions/workflow" -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
echo "Dépôt protégé : $D"
