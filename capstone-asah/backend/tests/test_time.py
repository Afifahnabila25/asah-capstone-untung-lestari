"""Tests for Indonesia-local operational date handling."""

import unittest
from datetime import datetime

from app.core.time import today_wib


class TodayWibTests(unittest.TestCase):
    def test_utc_2200_is_next_calendar_day_in_wib(self):
        now = datetime.fromisoformat("2026-12-16T22:00:00+00:00")
        self.assertEqual(today_wib(now).isoformat(), "2026-12-17")

    def test_utc_1659_remains_same_calendar_day_in_wib(self):
        now = datetime.fromisoformat("2026-12-16T16:59:00+00:00")
        self.assertEqual(today_wib(now).isoformat(), "2026-12-16")

    def test_utc_1700_is_same_calendar_day_in_wib(self):
        now = datetime.fromisoformat("2026-12-16T17:00:00+00:00")
        self.assertEqual(today_wib(now).isoformat(), "2026-12-17")

    def test_naive_datetime_is_rejected(self):
        with self.assertRaises(ValueError):
            today_wib(datetime(2026, 12, 16, 22, 0))


if __name__ == "__main__":
    unittest.main()
