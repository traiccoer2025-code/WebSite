CREATE TABLE IF NOT EXISTS role_history (id serial PRIMARY KEY, member_id int NOT NULL REFERENCES members ON DELETE CASCADE,
 role text NOT NULL CHECK (role IN ('coordinator','co_coordinator','convener','member')), from_date date NOT NULL, to_date date);

-- Records every role change, leaving and rejoining, however it happens.
CREATE OR REPLACE FUNCTION record_role_history() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO role_history (member_id, role, from_date, to_date) VALUES (NEW.id, NEW.role, NEW.joined_at, NEW.left_at);
  ELSIF NEW.left_at IS NULL AND (OLD.left_at IS NOT NULL OR NEW.role <> OLD.role) THEN
    UPDATE role_history SET to_date = today WHERE member_id = NEW.id AND to_date IS NULL;
    INSERT INTO role_history (member_id, role, from_date) VALUES (NEW.id, NEW.role, today);
  ELSIF NEW.left_at IS NOT NULL AND OLD.left_at IS NULL THEN
    UPDATE role_history SET to_date = NEW.left_at WHERE member_id = NEW.id AND to_date IS NULL;
  END IF;
  RETURN NULL;
END $$;

-- Existing members: rebuild earlier promotions from the activity log.
WITH changes AS (
  SELECT (details->>'id')::int AS member_id, details->>'role' AS role, (at AT TIME ZONE 'Asia/Kolkata')::date AS since, id AS seq
  FROM activity WHERE action = 'setRole'
), timeline AS (
  SELECT m.id AS member_id, CASE WHEN EXISTS (SELECT 1 FROM changes c WHERE c.member_id = m.id) THEN 'member' ELSE m.role END AS role, m.joined_at AS since, 0 AS seq FROM members m
  UNION ALL SELECT c.member_id, c.role, c.since, c.seq FROM changes c JOIN members m ON m.id = c.member_id
)
INSERT INTO role_history (member_id, role, from_date, to_date)
SELECT t.member_id, t.role, t.since, coalesce(lead(t.since) OVER (PARTITION BY t.member_id ORDER BY t.seq), m.left_at)
FROM timeline t JOIN members m ON m.id = t.member_id
WHERE NOT EXISTS (SELECT 1 FROM role_history);

DROP TRIGGER IF EXISTS member_role_history ON members;
CREATE TRIGGER member_role_history AFTER INSERT OR UPDATE ON members FOR EACH ROW EXECUTE FUNCTION record_role_history();
