# 0mod Core Tools

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](./LICENSE)
[![Tests](https://github.com/zeromodern/0mod-core/actions/workflows/test.yml/badge.svg)](https://github.com/zeromodern/0mod-core/actions/workflows/test.yml)

**Zero Server. Zero Uploads. Pure Browser Utility.**

Open-source client-side file tools powering [0mod.com](https://0mod.com). Every conversion runs locally in your browser — your files never touch a server.

- **Try them live:** [0mod.com](https://0mod.com)
- **Built by:** [Zero Modern](https://zeromodern.com)

## Included Tools

| Tool | Live | Source |
|---|---|---|
| **PDF Merge** — Combine & reorder PDFs locally | [0mod.com/pdf-merge](https://0mod.com/pdf-merge) | [`pdf-merge/`](./pdf-merge/) |
| **Image Converter** — Convert JPG, PNG, WebP, TIFF & images-to-PDF | [0mod.com/jpeg-to-pdf](https://0mod.com/jpeg-to-pdf) | [`image-converter/`](./image-converter/) |
| **Doc Converter** — PDF & Markdown conversion | [0mod.com/pdf-to-md](https://0mod.com/pdf-to-md) | [`doc-converter/`](./doc-converter/) |
| **JSON ↔ CSV** — Convert & preview structured data | [0mod.com](https://0mod.com) | [`json-to-csv/`](./json-to-csv/) |

## Run It Yourself (Simple)

No install, no account, no server required:

1. **Open directly:** Open any tool's `index.html` (e.g., `pdf-merge/index.html`) in your browser.
2. **Local server:** Run `./dev.sh` (macOS/Linux) or `dev.bat` (Windows) to serve locally at `http://localhost:8000`.

## Developers

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Run tests
npm test
```

## Why "Zero Server"?

- **Privacy by architecture:** Verify in DevTools → Network tab — zero file uploads leave your machine.
- **Readable & remixable:** Plain HTML/JS with locally vendored libraries in `shared/vendor/`. No obfuscation, no tracker beacons in this repo.
- **Offline-ready:** Download it, disconnect Wi-Fi, and the tools still run.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for details.

## License

[Apache-2.0](./LICENSE)
