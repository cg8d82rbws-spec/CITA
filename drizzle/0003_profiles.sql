ALTER TABLE events ADD COLUMN dm INTEGER DEFAULT 0;
--> statement-breakpoint
ALTER TABLE events ADD COLUMN df INTEGER DEFAULT 0;
--> statement-breakpoint
ALTER TABLE people ADD COLUMN nick TEXT;
--> statement-breakpoint
ALTER TABLE people ADD COLUMN profile TEXT;
--> statement-breakpoint
ALTER TABLE people ADD COLUMN paid TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX person_nick ON people(eid,nick);
--> statement-breakpoint
CREATE TABLE demo_events(id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, time TEXT NOT NULL, area TEXT NOT NULL, venue TEXT NOT NULL, cap INTEGER NOT NULL, m INTEGER NOT NULL, f INTEGER NOT NULL, dm INTEGER DEFAULT 0, df INTEGER DEFAULT 0, phase TEXT DEFAULT 'open', UNIQUE(day,time,area));
--> statement-breakpoint
CREATE TABLE demo_people(id INTEGER PRIMARY KEY AUTOINCREMENT, eid INTEGER NOT NULL REFERENCES demo_events(id) ON DELETE CASCADE, name TEXT NOT NULL, phone TEXT NOT NULL, age INTEGER NOT NULL, job TEXT NOT NULL, sex TEXT NOT NULL, fee INTEGER NOT NULL, code TEXT NOT NULL UNIQUE, state TEXT DEFAULT 'wait', picks TEXT, answers TEXT, photos TEXT, nick TEXT, profile TEXT, paid TEXT, UNIQUE(eid,phone));
--> statement-breakpoint
CREATE UNIQUE INDEX demo_nick ON demo_people(eid,nick);
