#!/bin/sh
set -eu
cd "$(dirname "$0")"
DIR=$(mktemp -d)
trap 'rm -rf "$DIR"' EXIT
python3 ../Table/build.py
"${CXX:-g++}" -std=c++17 -Wall -Wextra -Werror -pedantic realm.cpp -o "$DIR/realm"
"$DIR/realm" > "$DIR/cpp"
node compare.cjs > "$DIR/js"
cmp "$DIR/cpp" "$DIR/js"
echo "6,000 moves match across the native and browser rules."
if [ -f network.cjs ]; then node network.cjs; fi
