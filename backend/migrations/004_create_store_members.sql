CREATE TABLE store_members (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES roles(id),
    joined_at TIMESTAMP DEFAULT NOW(),
    PRIMARY KEY (user_id, store_id)
);
