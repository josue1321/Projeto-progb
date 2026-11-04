CREATE TABLE sale_items (
    id SERIAL PRIMARY KEY,
    quantity INTEGER NOT NULL,
    product_price DECIMAL(10, 2) NOT NULL,
    sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id)
);
