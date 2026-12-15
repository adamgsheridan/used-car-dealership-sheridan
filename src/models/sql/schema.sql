-- Used car dealership schema.
-- Safe to run on every server start: creating tables is IF NOT EXISTS and the upgrade steps at the end are repeatable.
-- Run this against a database that is used only for the dealership site.

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    first_name    VARCHAR(50)  NOT NULL,
    last_name     VARCHAR(50)  NOT NULL,
    email         VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'customer'
                  CHECK (role IN ('customer', 'employee', 'admin')),
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Deleting a category keeps its vehicles (they become uncategorized).
CREATE TABLE IF NOT EXISTS vehicles (
    id           SERIAL PRIMARY KEY,
    category_id  INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    make         VARCHAR(50)   NOT NULL,
    model        VARCHAR(50)   NOT NULL,
    year         SMALLINT      NOT NULL CHECK (year BETWEEN 1900 AND 2100),
    price        NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    mileage      INTEGER       NOT NULL DEFAULT 0 CHECK (mileage >= 0),
    description  TEXT,
    is_available BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- Images belong to a vehicle and are removed with it.
CREATE TABLE IF NOT EXISTS vehicle_images (
    id         SERIAL PRIMARY KEY,
    vehicle_id INTEGER      NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    image_url  VARCHAR(255) NOT NULL,
    is_primary BOOLEAN      NOT NULL DEFAULT FALSE
);

-- Reviews are removed with their author or their vehicle.
CREATE TABLE IF NOT EXISTS reviews (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER   NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
    vehicle_id INTEGER   NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    rating     SMALLINT  NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    TEXT      NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- A request is removed with its customer; if the vehicle is deleted the
-- request stays (vehicle_id becomes NULL, shown as a general request).
CREATE TABLE IF NOT EXISTS service_requests (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER   NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vehicle_id   INTEGER   REFERENCES vehicles(id) ON DELETE SET NULL,
    description  TEXT      NOT NULL,
    status       VARCHAR(20) NOT NULL DEFAULT 'submitted'
                 CHECK (status IN ('submitted', 'in_progress', 'completed', 'cancelled')),
    requested_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Employee notes on a request. The note survives if its author is deleted.
CREATE TABLE IF NOT EXISTS service_request_notes (
    id                 SERIAL PRIMARY KEY,
    service_request_id INTEGER   NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
    author_id          INTEGER   REFERENCES users(id) ON DELETE SET NULL,
    note               TEXT      NOT NULL,
    created_at         TIMESTAMP NOT NULL DEFAULT NOW()
);

-- One row per status change, so customers can see the history of a request.
CREATE TABLE IF NOT EXISTS service_request_history (
    id                 SERIAL PRIMARY KEY,
    service_request_id INTEGER     NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
    status             VARCHAR(20) NOT NULL,
    changed_by         INTEGER     REFERENCES users(id) ON DELETE SET NULL,
    changed_at         TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL,
    message    TEXT         NOT NULL,
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_category   ON vehicles(category_id);
CREATE INDEX IF NOT EXISTS idx_images_vehicle      ON vehicle_images(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_reviews_vehicle     ON reviews(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_requests_user       ON service_requests(user_id);

-- Upgrade for databases created before the statuses were renamed
-- ('pending' became 'submitted'). Does nothing on a new database.
ALTER TABLE service_requests DROP CONSTRAINT IF EXISTS service_requests_status_check;
UPDATE service_requests SET status = 'submitted' WHERE status = 'pending';
ALTER TABLE service_requests ALTER COLUMN status SET DEFAULT 'submitted';
ALTER TABLE service_requests ADD CONSTRAINT service_requests_status_check
    CHECK (status IN ('submitted', 'in_progress', 'completed', 'cancelled'));

-- Requests made before history tracking get a starting history entry.
INSERT INTO service_request_history (service_request_id, status, changed_by, changed_at)
SELECT sr.id, sr.status, sr.user_id, sr.requested_at
FROM service_requests sr
WHERE NOT EXISTS (
    SELECT 1 FROM service_request_history h WHERE h.service_request_id = sr.id
);

-- Login sessions (used by models/sessionStore.js).
CREATE TABLE IF NOT EXISTS session (
    sid    VARCHAR     PRIMARY KEY,
    sess   JSON        NOT NULL,
    expire TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_session_expire ON session(expire);
