import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "cloudflare" / "migrations"


class D1SnapshotMigrationTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.executescript((MIGRATIONS / "0001_trends.sql").read_text(encoding="utf-8"))
        self.db.executescript((MIGRATIONS / "0002_snapshot_constraints.sql").read_text(encoding="utf-8"))

    def tearDown(self):
        self.db.close()

    def insert(self, *, row_id=1, payload='{"items":[]}', generated_at="2026-12-28T00:00:00.000Z", source_errors="[]"):
        self.db.execute(
            "INSERT INTO trend_snapshot(id,payload,generated_at,source_errors) VALUES(?,?,?,?)",
            (row_id, payload, generated_at, source_errors),
        )

    def test_accepts_valid_snapshot_and_valid_update(self):
        self.insert()
        self.db.execute(
            "UPDATE trend_snapshot SET payload=?,source_errors=? WHERE id=1",
            ('{"items":[{"id":"hn-1"}]}', '["GitHub: temporary error"]'),
        )
        row = self.db.execute("SELECT payload,source_errors FROM trend_snapshot WHERE id=1").fetchone()
        self.assertEqual(row, ('{"items":[{"id":"hn-1"}]}', '["GitHub: temporary error"]'))

    def test_rejects_invalid_and_non_object_json_payloads(self):
        for payload in ("{broken", "[]", "null", '"text"', "42"):
            with self.subTest(payload=payload), self.assertRaises(sqlite3.DatabaseError):
                self.insert(payload=payload)

    def test_rejects_blank_generated_timestamp(self):
        for timestamp in ("", " ", "   "):
            with self.subTest(timestamp=timestamp), self.assertRaises(sqlite3.DatabaseError):
                self.insert(generated_at=timestamp)

    def test_rejects_non_array_source_errors_on_insert_and_update(self):
        for source_errors in ("{}", '"error"', "null", "not-json"):
            with self.subTest(source_errors=source_errors), self.assertRaises(sqlite3.DatabaseError):
                self.insert(source_errors=source_errors)
        self.insert()
        for source_errors in ("{}", "null", "not-json"):
            with self.subTest(update_source_errors=source_errors), self.assertRaises(sqlite3.DatabaseError):
                self.db.execute(
                    "UPDATE trend_snapshot SET source_errors=? WHERE id=1",
                    (source_errors,),
                )

    def test_enforces_singleton_snapshot_id(self):
        with self.assertRaises(sqlite3.DatabaseError):
            self.insert(row_id=2)

    def test_migrations_are_idempotent_and_preserve_existing_snapshot(self):
        self.insert()
        self.db.executescript((MIGRATIONS / "0001_trends.sql").read_text(encoding="utf-8"))
        self.db.executescript((MIGRATIONS / "0002_snapshot_constraints.sql").read_text(encoding="utf-8"))
        row = self.db.execute("SELECT payload FROM trend_snapshot WHERE id=1").fetchone()
        self.assertEqual(row, ('{"items":[]}',))


if __name__ == "__main__":
    unittest.main()
