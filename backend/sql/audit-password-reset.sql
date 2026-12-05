ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS reset_hash varchar(64);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS reset_expires_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_reset_hash ON peerup.users(reset_hash);
