-- ============================================================
-- LifeLine — MySQL schema
-- Import this file in phpMyAdmin (Import tab) or:
--   mysql -u root < api/schema.sql
--
-- One real table per collection. Each row's flexible fields are
-- stored in a JSON column so you can query them from phpMyAdmin:
--   SELECT data->>'$.name' AS name, data->>'$.area' AS area
--   FROM donors WHERE data->>'$.bloodGroup' = 'O+';
-- ============================================================

CREATE DATABASE IF NOT EXISTS lifeline
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lifeline;

CREATE TABLE IF NOT EXISTS donors (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS patients (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS camps (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hospitals (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS requests (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sos (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transfers (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donations (
  id         VARCHAR(40) PRIMARY KEY,
  data       JSON NOT NULL,
  updated_at BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;
