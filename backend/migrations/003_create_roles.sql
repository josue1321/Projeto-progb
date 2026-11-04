CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    store_id INTEGER REFERENCES stores(id),
    permissions TEXT NOT NULL DEFAULT '',
    UNIQUE (store_id, name)
);
