# AGENTS.md

Instructions for agents working on Study.

- Read `docs/design.md` first. It is the contract: the views, the addresses, the data files, the rules.
  Open the approved mocks in `design/mocks/` in a browser.
- The rules that do not bend are at the top of `docs/design.md`: a tool the whole time, only public-domain or
  openly licensed data with the license read at its source, a static site with nothing loaded from elsewhere,
  no tracking.
- Keep to your own folders (the table in `docs/design.md`). If the contract needs to change, change
  `docs/design.md` in the same commit and say so.
- Documentation moves with the work: `README.md`, `docs/` and this file are updated in the same piece of work.
- Write plainly, for a reader who is learning. Do not say anywhere what has or has not been tested.
- Python is run with `uv` (`uv run ...`). Do not add a JavaScript framework or bundler.
- Never commit downloaded source files, `.cache/` or `dist/`.
