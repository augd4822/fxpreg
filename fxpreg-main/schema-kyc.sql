-- ─────────────────────────────────────────────────────────────────────────────
-- FinxaPay KYC / KYB registration schema (complete).
--
-- Mirrors the 8 nav tabs of the registration flow. KYC (individual) and KYB
-- (business) verification are kept as logically separate tables even though
-- both are "verification", because they map to two different compliance regimes.
--
-- Apply with: wrangler d1 execute finxapayservices --file=./schema-kyc.sql
-- ─────────────────────────────────────────────────────────────────────────────

-- Account holders. Created at registration; verified via email OTP.
CREATE TABLE IF NOT EXISTS users (
  id          TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name        TEXT    NOT NULL,
  email       TEXT    NOT NULL UNIQUE,
  mobile      TEXT    NOT NULL UNIQUE,
  password    TEXT    NOT NULL,                  -- PBKDF2 hash (salt + digest)
  role        TEXT    NOT NULL DEFAULT 'fxpclient',
  submitted   INTEGER NOT NULL DEFAULT 0,        -- 1 once the KYC/KYB app is submitted
  is_verified INTEGER NOT NULL DEFAULT 0,        -- 1 once email OTP is confirmed
  created_at  TEXT    DEFAULT (datetime('now')),
  updated_at  TEXT    DEFAULT (datetime('now'))
);

-- One row per user. Holds the account-type gate plus every "always shown"
-- individual tab (About You, Verify Identity, Your Address, Secure Account)
-- and the review / submission status. Per-tab completion flags drive the
-- dynamic stepper (7 steps for individuals, 8 for businesses).
CREATE TABLE IF NOT EXISTS kyc_profiles (
  user_id            TEXT    PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

  -- ⭐ Hard gate — everything downstream branches from this.
  account_type       TEXT,                       -- 'individual' | 'business'

  -- 1. About You
  first_name         TEXT,
  middle_name        TEXT,
  last_name          TEXT,
  suffix             TEXT,
  date_of_birth      TEXT,                        -- validated 18+
  email              TEXT,                        -- mirrored from users.email (set at registration)
  mobile             TEXT,                        -- mirrored from users.mobile (set at registration)
  citizenship        TEXT,
  employment_status  TEXT,

  -- 2. Verify Identity (KYC)
  id_type            TEXT,                        -- ssn | itin | national_id | passport
  id_number          TEXT,
  nationality        TEXT,
  occupation         TEXT,
  annual_income      TEXT,
  source_of_income   TEXT,
  account_purpose    TEXT,

  -- 4. Your Address
  street1            TEXT,
  street2            TEXT,
  city               TEXT,
  state              TEXT,
  postal_code        TEXT,
  country            TEXT,

  -- 6. Secure Account (secrets/2FA live in KV / auth; here we track status)
  two_fa_enabled     INTEGER DEFAULT 0,
  backup_codes_saved INTEGER DEFAULT 0,
  security_question  TEXT,
  security_answer    TEXT,                        -- hashed

  -- 8. Review & Submit
  terms_accepted     INTEGER DEFAULT 0,
  kyc_status         TEXT    DEFAULT 'draft',     -- draft | pending | approved | needs_info
  submitted_at       TEXT,

  -- per-tab completion flags
  about_complete     INTEGER DEFAULT 0,
  identity_complete  INTEGER DEFAULT 0,
  business_complete  INTEGER DEFAULT 0,
  address_complete   INTEGER DEFAULT 0,
  bank_complete      INTEGER DEFAULT 0,
  secure_complete    INTEGER DEFAULT 0,
  docs_complete      INTEGER DEFAULT 0,
  review_complete    INTEGER DEFAULT 0,

  created_at         TEXT    DEFAULT (datetime('now')),
  updated_at         TEXT    DEFAULT (datetime('now'))
);

-- 3. Business Details (KYB) — only populated for business accounts. 1:1 with user.
CREATE TABLE IF NOT EXISTS kyb_profiles (
  user_id              TEXT    PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  legal_business_name  TEXT,
  dba_name             TEXT,
  ein                  TEXT,                      -- Employer Identification Number
  entity_type          TEXT,                      -- LLC | Corp | Sole Prop | Partnership
  state_of_incorp      TEXT,
  business_website     TEXT,
  officer_name         TEXT,
  officer_title        TEXT,
  officer_ownership    REAL,                      -- ownership %
  created_at           TEXT    DEFAULT (datetime('now')),
  updated_at           TEXT    DEFAULT (datetime('now'))
);

-- Beneficial owners (25%+ ownership) — required for KYB compliance. Many per user.
CREATE TABLE IF NOT EXISTS beneficial_owners (
  id          TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id     TEXT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name   TEXT    NOT NULL,
  title       TEXT,
  ownership   REAL,                              -- ownership %
  created_at  TEXT    DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_beneficial_owners_user ON beneficial_owners(user_id);

-- 5. Payout Bank. 1:1 with user. Routing/SWIFT-BIC/IBAN stored in one dynamic field.
CREATE TABLE IF NOT EXISTS kyc_bank_accounts (
  user_id         TEXT    PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bank_name       TEXT,
  account_type    TEXT,                          -- Checking | Savings
  account_holder  TEXT,
  account_number  TEXT,
  routing_swift   TEXT,                          -- Routing / SWIFT-BIC / IBAN (dynamic by country)
  bank_address    TEXT,
  created_at      TEXT    DEFAULT (datetime('now')),
  updated_at      TEXT    DEFAULT (datetime('now'))
);

-- 7. Upload Docs. One row per uploaded document, keyed by doc_type.
CREATE TABLE IF NOT EXISTS kyc_documents (
  id          TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id     TEXT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doc_type    TEXT    NOT NULL,                  -- id_front | id_back | proof_address | selfie | business_reg | ein_letter
  r2_key      TEXT    NOT NULL,
  created_at  TEXT    DEFAULT (datetime('now')),
  UNIQUE(user_id, doc_type)
);

CREATE INDEX IF NOT EXISTS idx_kyc_documents_user ON kyc_documents(user_id);
