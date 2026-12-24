// api/_utils/__fixtures__/scheduledJobHandlers.js
//
// The scheduler guard (row F, Dec 2026): THE LIST of handlers that admit only `Authorization: Bearer <CRON_SECRET>`
// through api/_utils/cronSecretAuth.js. The census (api/_utils/cronSecretAuth.census.test.js) holds the repo to it in
// both directions — every file that calls the guard is listed, every listed file calls it in the one form, and every
// path in vercel.json's crons is listed — and the runtime matrix (api/cron/schedulerGuard.everyHandler.test.js) calls
// every listed handler with each refused credential and with the bearer.
//
// Each entry: `file` (repo-relative); `scheduled` (a vercel.json cron path; the census checks it both ways); `methods`
// when the handler answers 405 to every other method BEFORE its guard (absent: every method reaches the guard; either
// way, an OPTIONS preflight (200) or the fantasytimes rate limiter (429) may answer first, with no work);
// `query` when the handler needs one to reach its guard at all (activate-training-pod's dark gate answers 404 first)
// or to get past a second gate after it (debug-tournaments and migrate-dates refuse without ?testMode=true, AFTER the
// guard: testMode never admits anyone on its own).
//
// The 52 handlers of the founder's list (row F), plus film-room-debrief (DF-7's guard, the meaning the guard keeps) and
// activate-training-pod (an internal route called by training-pick with the same bearer), so one form is left
// (the founder's Q-2). plan-wake (beta task 3.1), setup-scan (beta task 5.2), plan-check (beta task 3.2) and direction-plans-job (plans from a direction, session 3) joined when they were built. api/agent/decide.js is fenced (BUILD_RULES §1) and keeps its own check: not listed.

export const GUARDED_HANDLERS = Object.freeze([
  Object.freeze({ file: 'api/cron/agent-batch-review.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/agent-daily-scores.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/agent-evaluate.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/baggerbomb-v4-daily-scores.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/compute-briefs.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/compute-daily-baggerbomb-levels.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/compute-daily-regime-brief.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/compute-estimates.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/compute-index-intelligence.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/compute-institutional-intelligence.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/compute-rankings.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/daily-bars.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/direction-plans-job.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/film-room-debrief.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/film-tape-candles.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/film-tape-close.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/huddle-worker.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/intraday-poll.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/intraday-validate.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/live-draft-fire.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/mandate-evaluate.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/mandate-rollover.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/plan-check.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/plan-wake.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/process-draft-claims.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/process-pending-reflections.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/promote-discover-themes.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/season-daily-evaluate.js', scheduled: false }),
  Object.freeze({ file: 'api/cron/season-pit-stop-manage.js', scheduled: false }),
  Object.freeze({ file: 'api/cron/setup-evidence-sweep.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/setup-scan.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/snake-draft-autopick.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/snake-draft-daily-scores.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/tournament-orchestrator.js', scheduled: true }),
  Object.freeze({ file: 'api/cron/voice-layer-cache.js', scheduled: true }),
  Object.freeze({ file: 'api/earnings/debug-tournaments.js', scheduled: false, query: { testMode: 'true' } }),
  Object.freeze({ file: 'api/earnings/migrate-dates.js', scheduled: false, query: { testMode: 'true', dryRun: 'true' } }),
  Object.freeze({ file: 'api/fantasytimes/art-director.js', scheduled: false, methods: ['POST'] }),
  Object.freeze({ file: 'api/fantasytimes/backfill-visuals.js', scheduled: false, methods: ['GET'] }),
  Object.freeze({ file: 'api/fantasytimes/cleanup.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/generate-column.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/generate-econ.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/generate-macro.js', scheduled: false }),
  Object.freeze({ file: 'api/fantasytimes/generate-mover.js', scheduled: false }),
  Object.freeze({ file: 'api/fantasytimes/generate-pulse.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/generate-recap.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/ingest-cleanup.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/ingest-earnings.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/ingest-econ.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/poll-batch.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/scan-movers.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/submit-earnings-batch.js', scheduled: true }),
  Object.freeze({ file: 'api/fantasytimes/test-art-director.js', scheduled: false, methods: ['GET'] }),
  Object.freeze({ file: 'api/fantasytimes/test-ingestion.js', scheduled: false }),
  Object.freeze({ file: 'api/lobbies/cleanup-expired.js', scheduled: true }),
  Object.freeze({ file: 'api/options/resolve-tournament.js', scheduled: false }),
  Object.freeze({ file: 'api/options/transition-status.js', scheduled: false }),
  Object.freeze({ file: 'api/tournament/activate-training-pod.js', scheduled: false, methods: ['POST'], query: { nextArc: '1' } }),
]);
