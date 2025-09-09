MaVoyante — credits-based, one-to-one clairvoyance chat with realtime UX, wallet, per-message billing, reviews, and psychic payouts.

1) What the app does (short pitch)

Users buy coin bundles and open a private chat with a psychic. Each psychic reply consumes coins (fixed price per message, snapshot per session). Chat feels realtime (Firebase presence + tail), while MySQL is the source of truth for messages, money, and history. Users can review psychics; psychics get payouts of earned coins.

2) Main actors & journeys
A) Seeker (User)

Browse psychics (filters: specialties, price, online status).
Create account (email/password + email verify).
Receive welcome bonus coins (promo).
Buy bundle (Stripe → coins credited).
Start consultation (if psychic is available).
Chat: sends messages; only psychic replies cost coins.
If coins low → buy more; otherwise sending is blocked before psychic replies.
End session; leave review (1 per consultation).
See history (from MySQL, not Firebase).
B) Psychic (Advisor)
Created by admins 
Once created can manage profile, price per message, specialties.
Toggle status (online/offline). Status “busy” when in an active consultation.
Accept chat; reply → coins accrue per message.
Request payout (coins → fiat, admin approves).
See ratings & stats.
C) Admin
Manage psychics, specialties, bundles, promos, refunds, moderation.
Approve/settle payouts; see ledgers & KPIs.
3) Tech stack
Frontend (web)
Angular 16 + Angular Material + Bootstrap 5 (component styling)
RxJS + (optional) NgRx for state in Chat/Wallet
Firebase JS SDK (RTDB + FCM) for presence/typing/realtime tail
Stripe Elements (checkout)
Cloudinary (chat media uploads)
Firebase RTDB + FCM (presence, typing, realtime tail)
Stripe Elements (checkout)
Cloudinary (media in chat)

Backend
NestJS + TypeScript
Sequelize ORM, MySQL 8
Firebase Admin SDK (server writes to RTDB, mints custom tokens)
Stripe SDK (orders/payments)
OpenAPI (Swagger)
Infra/Dev
GitHub, CPanel
Env: MYSQL_URL, REDIS_URL, STRIPE_KEYS, FIREBASE_SERVICE_ACCOUNT,...
4) Realtime vs. persistence (key design)
Firebase RTDB: presence (/presence/*), typing (/typing/*), and last N messages for the active chat (fan-out). Cheap, snappy.
MySQL: canonical store for messages, wallet, billing, reviews, history.
Server-first write: client → API → (tx) write to MySQL (+billing) → publish to Firebase.
This guarantees idempotency and prevents paid-but-lost messages.

5) Business rules & constraints (hard requirements)
Single active consultation per psychic
Field psychics.current_consultation_id is UNIQUE (nullable). Set on start; clear on end.
Per-message billing
Charge only on psychic messages. Snapshot the price at consultation start (consultations.price_per_message_snapshot).
Wallet integrity via ledger
wallets.coins_balance is a cached sum of immutable wallet_tx rows.
Never mutate balances without a wallet_tx in a transaction.
Idempotency
Each message has a GUID (ULID/KSUID); messages(message_guid) is UNIQUE.
message_bill.message_id is PK → cannot bill twice.
Insufficient funds
If user balance < price when a psychic tries to reply, block the reply and prompt top-up.
Payouts
Two-step: lock coins with a wallet_tx(kind='payout_lock'), then settle (payout_settle) on payment execution.
Reviews
One review per consultation_id, only after status != active.
Moderation
Users can report messages; admins can refund (reverse tx), ban, or soft-delete content.
Cost control
Firebase stores only the tail; MySQL stores the archive. Presence & typing are ephemeral (Firebase-only).

Minimal Firebase message template (for reference in the app)
/chats/{consultationId}/messages/{messageGuid} = {
  id: "{messageGuid}",           // same as messages.message_guid
  from: "{fromUserId}",
  kind: "user" | "psychic" | "system",
  text: "message content",       // or omitted if media only
  media: { url, mime, w, h }?,   // optional lightweight pointer
  ts: 1712345678901,             // ms since epoch (UTC)
  seq: 123                       // monotonic per chat (optional)
}

/presence/{userId} = {
  state: "online" | "offline",
  last_seen: 1712345678901
}

/psychicStatus/{psychicUserId} = {
  state: "available" | "busy" | "offline",
  last_seen: 1712345678901,
  active_consultation_id: 42    // null when available/offline
}

/typing/{consultationId}/{userId} = true | false
Keep Firebase lean (tail only). Full text/history lives in MySQL.

MySQL schema (clear presentation)
Below is a compact, production-ready schema overview. Types shown as MySQL types; PK, FK, UQ, IDX called out.
-- Recommended DB defaults
SET NAMES utf8mb4;
SET time_zone = '+00:00';
-- =========================
-- USERS & ROLES
-- =========================
CREATE TABLE users (
  id                BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  email             VARCHAR(191) NOT NULL UNIQUE,
  password_hash     VARCHAR(255) NOT NULL,
  display_name      VARCHAR(100) NOT NULL,
  role_default      ENUM('user','psychic','admin','moderator') NOT NULL DEFAULT 'user',
  status            ENUM('active','blocked','deleted') NOT NULL DEFAULT 'active',
  email_verified_at DATETIME NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE roles (
  id   BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(64) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_roles (
  user_id BIGINT UNSIGNED NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed roles (optional)
-- INSERT INTO roles(name) VALUES ('user'),('psychic'),('admin'),('moderator');

-- =========================
-- PSYCHICS & SPECIALTIES
-- =========================
CREATE TABLE psychics (
  user_id                    BIGINT UNSIGNED PRIMARY KEY,
  created_by_admin_user_id   BIGINT UNSIGNED NOT NULL,
  status                     ENUM('inactive','active','suspended') NOT NULL DEFAULT 'inactive',
  kyc_status                 ENUM('unverified','verified','rejected') NOT NULL DEFAULT 'unverified',
  onboarding_status          ENUM('pending','completed') NOT NULL DEFAULT 'pending',
  display_name               VARCHAR(100) NOT NULL,
  bio                        TEXT NULL,
  avatar_url                 VARCHAR(512) NULL,
  languages_json             JSON NULL,           -- e.g., ["fr","en"]
  coins_per_message          INT UNSIGNED NOT NULL,
  commission_pct             DECIMAL(5,2) NOT NULL DEFAULT 70.00,
  likes_count                INT UNSIGNED NOT NULL DEFAULT 0,
  trust_score                DECIMAL(3,2) NULL,
  current_consultation_id    BIGINT UNSIGNED NULL UNIQUE,  -- FK added later
  created_at                 DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                 DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_psychics_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_psychics_created_by FOREIGN KEY (created_by_admin_user_id) REFERENCES users(id),
  CONSTRAINT chk_psy_price CHECK (coins_per_message > 0),
  CONSTRAINT chk_psy_comm  CHECK (commission_pct >= 0 AND commission_pct <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE specialties (
  id    BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  slug  VARCHAR(64) NOT NULL UNIQUE,
  label VARCHAR(128) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE psychic_specialties (
  psychic_user_id BIGINT UNSIGNED NOT NULL,
  specialty_id    BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (psychic_user_id, specialty_id),
  CONSTRAINT fk_psy_spec_psy  FOREIGN KEY (psychic_user_id) REFERENCES psychics(user_id),
  CONSTRAINT fk_psy_spec_spec FOREIGN KEY (specialty_id)   REFERENCES specialties(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================
-- WALLETS & IMMUTABLE LEDGER
-- =========================
CREATE TABLE wallets (
  id            BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL UNIQUE,
  coins_balance INT NOT NULL DEFAULT 0, -- cached; always maintained via wallet_tx
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE wallet_tx (
  id          BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  wallet_id   BIGINT UNSIGNED NOT NULL,
  kind        ENUM('signup_bonus','bundle_credit','message_debit','message_credit','refund','admin_adjust','payout_lock','payout_settle') NOT NULL,
  coins_delta INT NOT NULL,
  ref_type    ENUM('order','message','payout','promo','admin') NULL,
  ref_id      BIGINT UNSIGNED NULL,
  note        VARCHAR(255) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tx_wallet_created (wallet_id, created_at),
  CONSTRAINT fk_tx_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================
-- BUNDLES / ORDERS / PAYMENTS
-- =========================
CREATE TABLE bundles (
  id           BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name         VARCHAR(128) NOT NULL,
  coins        INT UNSIGNED NOT NULL,
  price_cents  INT UNSIGNED NOT NULL,
  currency     CHAR(3) NOT NULL DEFAULT 'EUR',
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  CONSTRAINT chk_bundle CHECK (coins > 0 AND price_cents > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE orders (
  id             BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id        BIGINT UNSIGNED NOT NULL,
  bundle_id      BIGINT UNSIGNED NOT NULL,
  coins_snapshot INT UNSIGNED NOT NULL,
  total_cents    INT UNSIGNED NOT NULL,
  currency       CHAR(3) NOT NULL DEFAULT 'EUR',
  status         ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_user   FOREIGN KEY (user_id)   REFERENCES users(id),
  CONSTRAINT fk_order_bundle FOREIGN KEY (bundle_id) REFERENCES bundles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE payments (
  id                   BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  order_id             BIGINT UNSIGNED NOT NULL,
  provider             VARCHAR(32) NOT NULL,     -- e.g., 'stripe'
  provider_intent_id   VARCHAR(191) NOT NULL UNIQUE,
  amount_cents         INT UNSIGNED NOT NULL,
  currency             CHAR(3) NOT NULL DEFAULT 'EUR',
  status               ENUM('requires_action','succeeded','failed','refunded') NOT NULL,
  captured_at          DATETIME NULL,
  payload_json         JSON NULL,
  CONSTRAINT fk_payment_order FOREIGN KEY (order_id) REFERENCES orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================
-- CONSULTATIONS & MESSAGES
-- =========================
CREATE TABLE consultations (
  id                          BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id                     BIGINT UNSIGNED NOT NULL,  -- seeker
  psychic_user_id             BIGINT UNSIGNED NOT NULL,
  started_at                  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at                    DATETIME NULL,
  status                      ENUM('active','ended','cancelled','timeout') NOT NULL DEFAULT 'active',
  end_reason                  VARCHAR(64) NULL,
  price_per_message_snapshot  INT UNSIGNED NOT NULL,
  messages_count              INT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_consult_psy_status (psychic_user_id, status),
  CONSTRAINT fk_consult_user  FOREIGN KEY (user_id)         REFERENCES users(id),
  CONSTRAINT fk_consult_psy   FOREIGN KEY (psychic_user_id) REFERENCES psychics(user_id),
  CONSTRAINT chk_price_snap   CHECK (price_per_message_snapshot > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE messages (
  id                BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  consultation_id   BIGINT UNSIGNED NOT NULL,
  message_guid      CHAR(26) NOT NULL UNIQUE, -- ULID/KSUID recommended
  from_user_id      BIGINT UNSIGNED NOT NULL,
  to_user_id        BIGINT UNSIGNED NOT NULL,
  kind              ENUM('user','psychic','system') NOT NULL,
  content           TEXT NULL,
  has_media         TINYINT(1) NOT NULL DEFAULT 0,
  sent_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  delivered_at      DATETIME NULL,
  read_at           DATETIME NULL,
  INDEX idx_msg_consult (consultation_id, id),
  CONSTRAINT fk_msg_consult FOREIGN KEY (consultation_id) REFERENCES consultations(id),
  CONSTRAINT fk_msg_from    FOREIGN KEY (from_user_id)    REFERENCES users(id),
  CONSTRAINT fk_msg_to      FOREIGN KEY (to_user_id)      REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Idempotent per-message billing (only for psychic replies)
CREATE TABLE message_bill (
  message_id             BIGINT UNSIGNED PRIMARY KEY,
  debited_coins          INT UNSIGNED NOT NULL,
  billed_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_wallet_tx_id      BIGINT UNSIGNED NOT NULL,
  psychic_wallet_tx_id   BIGINT UNSIGNED NOT NULL,
  user_refund_wallet_tx_id    BIGINT UNSIGNED NULL,  -- optional reversal
  psychic_reversal_wallet_tx_id BIGINT UNSIGNED NULL,
  CONSTRAINT fk_bill_msg         FOREIGN KEY (message_id)           REFERENCES messages(id),
  CONSTRAINT fk_bill_user_tx     FOREIGN KEY (user_wallet_tx_id)    REFERENCES wallet_tx(id),
  CONSTRAINT fk_bill_psy_tx      FOREIGN KEY (psychic_wallet_tx_id) REFERENCES wallet_tx(id),
  CONSTRAINT fk_bill_user_refund FOREIGN KEY (user_refund_wallet_tx_id) REFERENCES wallet_tx(id),
  CONSTRAINT fk_bill_psy_rev     FOREIGN KEY (psychic_reversal_wallet_tx_id) REFERENCES wallet_tx(id),
  CONSTRAINT chk_bill_amount     CHECK (debited_coins > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE uploaded_file (
  id                BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  message_id        BIGINT UNSIGNED NULL,
  owner_user_id     BIGINT UNSIGNED NOT NULL,
  storage_provider  ENUM('cloudinary','s3','local') NOT NULL DEFAULT 'cloudinary',
  storage_key       VARCHAR(191) NOT NULL,
  mime              VARCHAR(64) NOT NULL,
  bytes             INT UNSIGNED NOT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_media_message (message_id),
  CONSTRAINT fk_media_msg  FOREIGN KEY (message_id)    REFERENCES messages(id),
  CONSTRAINT fk_media_user FOREIGN KEY (owner_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================
-- SOCIAL: REVIEWS & FAVORITES
-- =========================
CREATE TABLE reviews (
  id                BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  consultation_id   BIGINT UNSIGNED NOT NULL UNIQUE, -- one review per consultation
  user_id           BIGINT UNSIGNED NOT NULL,
  psychic_user_id   BIGINT UNSIGNED NOT NULL,
  rating            TINYINT UNSIGNED NOT NULL, -- 1..5
  text              TEXT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_review_consult FOREIGN KEY (consultation_id) REFERENCES consultations(id),
  CONSTRAINT fk_review_user    FOREIGN KEY (user_id)         REFERENCES users(id),
  CONSTRAINT fk_review_psy     FOREIGN KEY (psychic_user_id) REFERENCES psychics(user_id),
  CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE favorites (
  user_id         BIGINT UNSIGNED NOT NULL,
  psychic_user_id BIGINT UNSIGNED NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, psychic_user_id),
  CONSTRAINT fk_fav_user FOREIGN KEY (user_id)         REFERENCES users(id),
  CONSTRAINT fk_fav_psy  FOREIGN KEY (psychic_user_id) REFERENCES psychics(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================
-- PAYOUTS
-- =========================
CREATE TABLE payout_requests (
  id                    BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  psychic_user_id       BIGINT UNSIGNED NOT NULL,
  status                ENUM('pending','approved','rejected','paid') NOT NULL DEFAULT 'pending',
  requested_coins       INT UNSIGNED NOT NULL,
  est_amount_cents      INT UNSIGNED NOT NULL,
  currency              CHAR(3) NOT NULL DEFAULT 'EUR',
  payout_channel        ENUM('sepa','paypal') NOT NULL,
  iban_last4            CHAR(4) NULL,
  paypal_email          VARCHAR(191) NULL,
  wallet_tx_lock_id     BIGINT UNSIGNED NULL,
  wallet_tx_settle_id   BIGINT UNSIGNED NULL,
  created_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at          DATETIME NULL,
  CONSTRAINT fk_payout_psy     FOREIGN KEY (psychic_user_id)     REFERENCES psychics(user_id),
  CONSTRAINT fk_payout_lock    FOREIGN KEY (wallet_tx_lock_id)   REFERENCES wallet_tx(id),
  CONSTRAINT fk_payout_settle  FOREIGN KEY (wallet_tx_settle_id) REFERENCES wallet_tx(id),
  CONSTRAINT chk_payout_amount CHECK (requested_coins > 0 AND est_amount_cents >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================
-- MODERATION / PRESENCE (minimal)
-- =========================
CREATE TABLE reports (
  id              BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  reporter_user_id BIGINT UNSIGNED NOT NULL,
  target_type     ENUM('message','user','review') NOT NULL,
  target_id       BIGINT UNSIGNED NOT NULL,
  reason          TEXT NOT NULL,
  status          ENUM('open','reviewing','closed') NOT NULL DEFAULT 'open',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at     DATETIME NULL,
  resolver_admin_user_id BIGINT UNSIGNED NULL,
  CONSTRAINT fk_reporter_user FOREIGN KEY (reporter_user_id)      REFERENCES users(id),
  CONSTRAINT fk_report_resolver FOREIGN KEY (resolver_admin_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE availability_log (
  id               BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  psychic_user_id  BIGINT UNSIGNED NOT NULL,
  status           ENUM('online','offline','busy') NOT NULL,
  at               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_avail_psy FOREIGN KEY (psychic_user_id) REFERENCES psychics(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;