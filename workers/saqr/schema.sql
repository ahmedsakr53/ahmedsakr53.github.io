-- عالم صقر — جداول الحسابات والنقط (D1 / SQLite)
-- كل الأرقام بتتحسب من events، مفيش عمود "نقط" بيتعدّل يدوي.

CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  google_sub  TEXT NOT NULL UNIQUE,          -- معرّف جوجل الثابت (sub)
  email       TEXT NOT NULL,                 -- للإدارة بس، مبيتعرضش في أي مكان عام
  name        TEXT NOT NULL DEFAULT '',      -- الاسم من جوجل
  picture     TEXT NOT NULL DEFAULT '',      -- رابط صورة جوجل
  created_at  INTEGER NOT NULL,
  last_seen   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,              -- 32 بايت عشوائي base64url
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  ua_hash     TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_exp  ON sessions(expires_at);

-- سجل النقط: كل صف = حدث واحد بيستاهل نقط. التكرار مرفوض بالقيد الفريد.
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,                 -- episode | exam | daily | weekly | attend
  ref         TEXT NOT NULL DEFAULT '',      -- معرّف الحلقة/المسار/اليوم
  day         TEXT NOT NULL DEFAULT '',      -- YYYY-MM-DD لو الحدث يومي
  pts         INTEGER NOT NULL,
  source      TEXT NOT NULL DEFAULT 'app',   -- app | migrated
  created_at  INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_once ON events(user_id, kind, ref, day);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);

-- ترحيل نقط الجهاز: مرة واحدة لكل مستخدم
CREATE TABLE IF NOT EXISTS migrations (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  at          INTEGER NOT NULL,
  note        TEXT NOT NULL DEFAULT ''
);
