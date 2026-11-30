#!/usr/bin/env bash
#
# What CI runs for michaelbryzek, the Astro site at bryzek.com.
#
# Landing this file enrols the repository: the fleet builds a repo exactly when
# a build script is on main. A broken script here holds every pull request in
# this repo, so confirm a change to it by hand before readying one:
#
#   dev ci verify --repo mbryzek/michaelbryzek --sha <head sha> --ref <branch> --no-post
#
# The build needs nothing beyond disk and npm, so there is no `# ci-needs:` line.
#
# Test health's declarations; `npm run test:unit` runs devops' helper as
# `dev ci step ci-test vitest`, which writes the reports named here.
#
# ci-test-reports: ci-test-reports/*/*.xml
# ci-test-lists: required
set -euo pipefail

echo "building ${CI_REPO:-michaelbryzek} @ ${CI_SHA:-working tree} (${CI_EVENT:-local}, clean=${CI_CLEAN_BUILD:-?})"

ci_report() {                    # ci_report covered|not-run "<short phrase>"
  local line="ci-$1: $2"
  echo "$line"
  [ -z "${CI_COVERAGE_FILE:-}" ] || printf '%s\n' "$line" >>"$CI_COVERAGE_FILE"
}

if ! grep -q 'dev ci step ci-test ' package.json; then
  echo "ci/build.slow.sh: no package.json script runs the test health helper" >&2
  exit 1
fi

# The lockfile is the contract.
npm ci

# astro check (types), prettier --check and vitest.
npm run check
ci_report covered "astro check + prettier + vitest"

# The verdict astro check cannot give: every page prerenders to build/.
npm run build
test -f build/index.html
test -f build/404.html
ci_report covered "astro build"
