# Product memory — Tin Ha Tai Ping

> Owned by fs-memory. Entries carry provenance and are invalidated when
> superseded. Verify before trusting.

## Decisions

- **2026-11-30 · Cost-optimized routing (user-confirmed: 慳 cost)** — supersedes
  the dev-tier choice below while keeping its gate policy:
  - **Dev bench tickets** (08+): `opencode-go/glm-5.3-flash`, thinking `low`
    — replaces kimi-k3.1-pro as the dev default. The codebase is now
    well-established (tokens, coordinator, 47 tests, ADR budgets), so the
    doctrine "fast models + good artifacts beat slow models" applies.
  - **Main session / takeover**: `opencode-go/glm-5.3` (the proven conductor
    of this entire pipeline).
  - **Gates** (architect/lead verdicts, fs-reviewer review gate): unchanged
    — `opencode-go/gpt-5.6-luna` (or gpt-6-luna), thinking `high`. Rare,
    one-off, "the one place never to save".
  - **Escalation**: ticket fails twice → kimi-k3.1-pro thinking high →
    luna high (attach failure context). Emergency if usage window exhausts:
    free tier (longcat-2.5-free / glm-5.3-flash-free) with tighter briefs.

- **2026-11-24 · Original model routing (SUPERSEDED 11-30 by the
  cost-optimized tiers above; kept for provenance)** — Gates on
  `opencode-go/gpt-5.6-luna` thinking high (empirical: 4 gate-grade
  dispatches, all PASS); dev tickets on `opencode-go/kimi-k3.1-pro`
  thinking low; escalation after two failures. Prior switch:
  `opencode/claude-opus-5-5` model access was disabled → user directed
  to opencode-go models. Kimi died 3× mid-run on the OpenCode Go 5-hour
  window (tickets 04, 06, 07) — all during low-value steps; briefs now
  put Android verification first and skip iOS smoke.

