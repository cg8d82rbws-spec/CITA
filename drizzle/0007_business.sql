CREATE TABLE visits (sid TEXT PRIMARY KEY, visitor TEXT NOT NULL, day TEXT NOT NULL, hour INTEGER NOT NULL, started INTEGER NOT NULL, seen INTEGER NOT NULL, source TEXT NOT NULL, device TEXT NOT NULL, opened INTEGER NOT NULL DEFAULT 0, submitted INTEGER NOT NULL DEFAULT 0, fresh INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX visit_day ON visits(day);
--> statement-breakpoint
CREATE INDEX visit_browser ON visits(visitor);
--> statement-breakpoint
CREATE TABLE visit_totals (id INTEGER PRIMARY KEY, sessions INTEGER NOT NULL, browsers INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE erasure_log (id INTEGER PRIMARY KEY, erased TEXT NOT NULL, reason TEXT NOT NULL, records INTEGER NOT NULL, files INTEGER NOT NULL);
