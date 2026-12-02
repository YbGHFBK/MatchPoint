CREATE TABLE IF NOT EXISTS registration_details (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    fullname VARCHAR(160) NOT NULL,
    birthdate DATE NOT NULL,
    gender TEXT NOT NULL,
    interests TEXT[] NOT NULL,
    country TEXT NOT NULL
);
