ALTER TABLE members ADD COLUMN IF NOT EXISTS joining_year int, ADD COLUMN IF NOT EXISTS graduation_year int;

-- Keeps the two years, timeline and ends_on in step, whichever one is written.
CREATE OR REPLACE FUNCTION sync_member_years() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.joining_year, NEW.graduation_year) IS DISTINCT FROM (OLD.joining_year, OLD.graduation_year)
     AND NEW.joining_year IS NOT NULL AND NEW.graduation_year IS NOT NULL THEN
    NEW.timeline := NEW.joining_year || '-' || right(NEW.graduation_year::text, 2);
    NEW.ends_on := make_date(NEW.graduation_year, 5, 31);
  ELSIF NEW.timeline IS NOT NULL THEN
    NEW.joining_year := left(NEW.timeline, 4)::int;
    NEW.graduation_year := extract(year FROM NEW.ends_on)::int;
  ELSIF TG_OP = 'UPDATE' AND OLD.timeline IS NOT NULL THEN
    NEW.joining_year := NULL;
    NEW.graduation_year := NULL;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS member_years ON members;
CREATE TRIGGER member_years BEFORE INSERT OR UPDATE ON members FOR EACH ROW EXECUTE FUNCTION sync_member_years();

-- Fill the new columns for members who already have a timeline.
UPDATE members SET timeline = timeline WHERE timeline IS NOT NULL;
