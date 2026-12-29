#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 || $1 == --help ]]; then
  cat <<'USAGE'
Print each place in docs/adr, internal-docs, AGENTS.md and GLOSSARY.md that names a file changed since
<base>, its folder, or its bare name when only one file has it: the names in brackets, then the start of the line.
Open each one and fix what is no longer true.

Usage: doc-lines.sh <base> [<head>]
  doc-lines.sh origin/main           the branch and its uncommitted changes
  doc-lines.sh abc123^ abc123        one commit, with the docs as they were in it
USAGE
  [[ ${1:-} == --help ]] && exit 0
  exit 2
fi

cd "$(git rev-parse --show-toplevel)"
base=$(git merge-base "$1" "${2:-HEAD}")
tree=()
[[ $# -eq 2 ]] && tree=("$2")

changed=$(
  git diff --no-renames --name-only "$base" ${tree[@]+"${tree[@]}"} -- ':!*.md'
  git diff --no-renames --name-only --diff-filter=D "$base" ${tree[@]+"${tree[@]}"} -- '*.md'
)
if [[ -z $changed ]]; then
  echo "No file changed that a doc could name."
  exit 0
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git ls-tree -r --name-only "$base" >"$work/files"

awk -v files="$work/files" -v plain="$work/names" '
  function escaped(text) { gsub(/[][\\.()*+?{}|^$]/, "\\\\&", text); return text }
  function basename(path) { sub(/.*\//, "", path); return path }
  BEGIN { while ((getline path < files) > 0) { known[path] = 1; count[basename(path)]++ } }
  {
    names[$0] = 1
    if (count[basename($0)] + !($0 in known) == 1) names[basename($0)] = 1
    folder = $0
    while (sub(/\/[^\/]+$/, "", folder) && split(folder, parts, "/") >= 3)
      if (folder !~ /^(apps|packages)\/[^\/]+\/(src(\/(components|features|lib))?|lib|tests)$/) names[folder "/?"] = 1
  }
  END {
    for (name in names) {
      isFolder = sub(/\/\?$/, "", name)
      print name >plain
      print "(^|[^A-Za-z0-9_.-])" escaped(name) (isFolder ? "/?" : "") "($|[^A-Za-z0-9_/.-]|[.]($|[^A-Za-z0-9]))"
    }
  }
' <<<"$changed" | sort -u >"$work/patterns"

status=0
git grep -nE -f "$work/patterns" ${tree[@]+"${tree[@]}"} -- docs/adr internal-docs AGENTS.md GLOSSARY.md >"$work/lines" || status=$?
[[ $status -gt 1 ]] && exit "$status"
if [[ $status -eq 1 ]]; then
  echo "No doc names a changed file."
  exit 0
fi

awk -v names="$work/names" -v tree="${2:-}" '
  BEGIN { while ((getline name < names) > 0) known[name] = 1 }
  {
    if (tree != "") $0 = substr($0, length(tree) + 2)
    match($0, /:[0-9]+:/)
    place = substr($0, 1, RSTART + RLENGTH - 2)
    text = substr($0, RSTART + RLENGTH)
    found = ""
    split("", here)
    for (name in known) if (index(text, name)) here[name] = 1
    for (name in here) {
      isPart = 0
      for (other in here) if (other != name && index(other, name)) isPart = 1
      if (!isPart) found = found (found == "" ? "" : ", ") name
    }
    print place " [" found "] " substr(text, 1, 200)
  }
' "$work/lines"
