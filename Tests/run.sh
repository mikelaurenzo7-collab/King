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
python3 ../Watch/build.py
"${CXX:-g++}" -std=c++17 -Wall -Wextra -Werror -pedantic watch.cpp -o "$DIR/watch"
"$DIR/watch" > "$DIR/watch-cpp"
node watch.cjs > "$DIR/watch-js"
cmp "$DIR/watch-cpp" "$DIR/watch-js"
echo "Nightwatch inputs, opponents and outcomes match across both runtimes."
node watch_network.cjs
"${CXX:-g++}" -std=c++17 -O2 -Wall -Wextra -Werror -pedantic winch.cpp -o "$DIR/winch"
"$DIR/winch" > "$DIR/winch-cpp"
node winch.cjs > "$DIR/winch-js"
cmp "$DIR/winch-cpp" "$DIR/winch-js"
echo "Winch poses, planted boots, grip contact, lift and interruption checks passed."
