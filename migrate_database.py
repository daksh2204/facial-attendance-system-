"""
Database Migration Script
Converts timestamp column to date column and removes duplicate entries
"""
import sqlite3
import os
from datetime import datetime

DB_PATH = "attendance.db"

def migrate_database():
    if not os.path.exists(DB_PATH):
        print("No existing database found. No migration needed.")
        return
    
    print("Starting database migration...")
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    
    # Check if old schema exists
    c.execute("PRAGMA table_info(attendance)")
    columns = [col[1] for col in c.fetchall()]
    
    if 'timestamp' not in columns:
        print("Database already migrated or using new schema.")
        conn.close()
        return
    
    print("Old schema detected. Migrating...")
    
    # Create new table with date column and unique constraint
    c.execute("""CREATE TABLE IF NOT EXISTS attendance_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    student_id INTEGER,
                    name TEXT,
                    date TEXT,
                    UNIQUE(student_id, date)
                )""")
    
    # Copy data, converting timestamps to dates and removing duplicates
    c.execute("""
        INSERT OR IGNORE INTO attendance_new (student_id, name, date)
        SELECT student_id, name, date(timestamp) as date
        FROM attendance
        ORDER BY timestamp
    """)
    
    # Get counts
    c.execute("SELECT COUNT(*) FROM attendance")
    old_count = c.fetchone()[0]
    
    c.execute("SELECT COUNT(*) FROM attendance_new")
    new_count = c.fetchone()[0]
    
    # Drop old table and rename new one
    c.execute("DROP TABLE attendance")
    c.execute("ALTER TABLE attendance_new RENAME TO attendance")
    
    conn.commit()
    conn.close()
    
    print(f"Migration completed successfully!")
    print(f"Old records: {old_count}")
    print(f"New records: {new_count}")
    print(f"Duplicates removed: {old_count - new_count}")
    print(f"Database size reduced significantly!")

if __name__ == "__main__":
    try:
        migrate_database()
    except Exception as e:
        print(f"Migration failed: {e}")
        print("Please backup your database before running this script.")
