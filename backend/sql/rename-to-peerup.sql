-- One-time migration for installations created before the PeerUp rename.
-- Renaming the schema keeps existing questions, answers, and indexes intact.
ALTER SCHEMA mindboost RENAME TO peerup;
REVOKE ALL ON SCHEMA peerup FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE peerup.questions FROM PUBLIC, anon, authenticated;
