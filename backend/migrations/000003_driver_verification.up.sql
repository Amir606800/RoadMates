BEGIN;

ALTER TABLE driver_applications ADD COLUMN vehicle_type text NOT NULL DEFAULT 'car'
    CHECK (vehicle_type IN ('car', 'van', 'motorcycle'));
ALTER TABLE driver_applications ADD COLUMN pin_fingerprint bytea;

-- FINs are unique across accounts. A returning applicant can reuse the same
-- FIN for a corrected application, while another account cannot claim it.
CREATE TABLE driver_pin_identities (
    pin_fingerprint bytea PRIMARY KEY CHECK (octet_length(pin_fingerprint) = 32),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX driver_applications_pin_fingerprint_idx
    ON driver_applications(pin_fingerprint) WHERE pin_fingerprint IS NOT NULL;

COMMIT;
