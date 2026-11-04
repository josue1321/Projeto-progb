INSERT INTO roles (id, name, store_id, permissions)
VALUES (1, 'Admin', NULL, '');

-- Users
INSERT INTO users (id, name, email, password_hash) VALUES
(1, 'Alice Souza', 'alice@exemplo.com', 'senhasegura1'),
(2, 'Ze Lima', 'ze@loja.com', 'senhasegura2'),
(3, 'Carol Santos', 'carol@exemplo.com', 'senhasegura3'),
(4, 'David Silva', 'david@exemplo.com', 'senhasegura4');

-- store
INSERT INTO stores (id, name) VALUES
(1, 'Loja do ze');

-- Roles
INSERT INTO roles (id, name, store_id, permissions) VALUES
(2, 'Gerente', 1, 'products.manage,sales.create,sales.view_all,sales.cancel_paid,members.view'),
(3, 'Caixa', 1, 'sales.create');

-- Store members
INSERT INTO store_members (user_id, store_id, role_id) VALUES
(1, 1, 1),
(2, 1, 2),
(3, 1, 3);

-- Invites
INSERT INTO store_invites (store_id, email, role_id, invited_by_id, status, expires_at) VALUES
(1, 'carol@exemplo.com', 3, 1, 'Accepted', NOW() + INTERVAL '7 days'),
(1, 'david@exemplo.com', 3, 1, 'Pending', NOW() + INTERVAL '7 days');

-- Products
INSERT INTO products (id, name, description, price, stock_quantity, store_id) VALUES
(1, 'Cafe 250g', 'Cafe pilao', 18.90, 48, 1),
(2, 'Agua com gas 500ml', 'Garrafa de agua com gas indaia', 3.50, 120, 1),
(3, 'Pao de milho', 'Pao de milho artesanal', 7.25, 29, 1),
(4, 'Leite 1L', 'Saco de leite', 5.80, 57, 1);

-- Sales
INSERT INTO sales (id, total_price, payment_method, status, user_id, store_id) VALUES
(1, 45.05, 'Pix', 'Paid', 3, 1),
(2, 17.40, 'Cash', 'Paid', 3, 1),
(3, 14.00, 'CreditCard', 'Pending', 2, 1);

-- Sales items
INSERT INTO sale_items (quantity, product_price, sale_id, product_id) VALUES
(2, 18.90, 1, 1),
(1, 7.25, 1, 3),
(3, 5.80, 2, 4),
(4, 3.50, 3, 2);
