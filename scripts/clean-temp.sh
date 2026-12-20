#!/usr/bin/env bash
set -euo pipefail
# Run inside the API container. Only expired directories created by this application are eligible.
node - <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const root = '/media/tmp';
if (!fs.existsSync(root)) process.exit(0);
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || !/^download-[A-Za-z0-9]{6}$/.test(entry.name)) continue;
  const file = path.join(root, entry.name);
  if (Date.now() - fs.statSync(file).mtimeMs > 24 * 60 * 60 * 1000) {
    fs.rmSync(file, { recursive: true });
    console.log('Temporal expirado:', entry.name);
  }
}
NODE
