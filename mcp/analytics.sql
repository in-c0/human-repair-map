-- Acquisition telemetry is separate from the immutable scientific event ledger.
-- One row per day/client/channel/cohort/stage/outcome. Empty client = unlinked.
CREATE TABLE IF NOT EXISTS acquisition_daily (
  day TEXT NOT NULL,
  cohort TEXT NOT NULL CHECK (cohort IN ('unattributed_mcp','unattributed_rest','crawler','internal_declared','controlled_test')),
  channel TEXT NOT NULL CHECK (channel IN ('mcp','rest')),
  client TEXT NOT NULL,
  stage TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('ok','error')),
  n INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, cohort, channel, client, stage, outcome)
) WITHOUT ROWID;
