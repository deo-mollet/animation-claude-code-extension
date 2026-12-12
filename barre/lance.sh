#!/bin/sh
# Compile l'app de la barre de menus (la première fois, ou quand le source change), puis l'ouvre si elle ne tourne pas.
# macOS seulement, et seulement si les outils de développement (swiftc) sont installés : sinon rien, sans fenêtre.
[ "$(uname)" = Darwin ] || exit 0
xcode-select -p >/dev/null 2>&1 || exit 0

src="$(cd "$(dirname "$0")" && pwd)/ClaudeBarre.swift"
app="${CLAUDE_PLUGIN_DATA:-$HOME/.claude/barre-claude}/ClaudeBarre.app"
bin="$app/Contents/MacOS/ClaudeBarre"

if [ ! -x "$bin" ] || [ "$src" -nt "$bin" ]; then
  mkdir -p "$app/Contents/MacOS"
  cat > "$app/Contents/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>com.deo-mollet.claude-barre</string>
  <key>CFBundleName</key><string>ClaudeBarre</string>
  <key>CFBundleExecutable</key><string>ClaudeBarre</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSUIElement</key><true/>
</dict></plist>
EOF
  xcrun swiftc -O "$src" -o "$bin.neuf" || exit 1
  mv "$bin.neuf" "$bin"
  pkill -x ClaudeBarre # l'ancienne version laisse la place
fi

pgrep -x ClaudeBarre >/dev/null || open -g "$app"
