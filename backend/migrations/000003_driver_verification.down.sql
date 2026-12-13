BEGIN;
DROP TABLE driver_pin_identities;
DROP INDEX driver_applications_pin_fingerprint_idx;
ALTER TABLE driver_applications DROP COLUMN pin_fingerprint;
ALTER TABLE driver_applications DROP COLUMN vehicle_type;
COMMIT;
