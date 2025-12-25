CREATE DATABASE IF NOT EXISTS sushibar_db;
USE sushibar_db;

-- Таблица пользователей
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Таблица сотрудников
CREATE TABLE employees (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    position ENUM('chef', 'waiter', 'manager', 'delivery', 'other') NOT NULL,
    salary DECIMAL(10, 2) NOT NULL,
    hire_date DATE NOT NULL,
    status ENUM('active', 'inactive', 'vacation') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Таблица категорий меню
CREATE TABLE menu_categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    display_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица блюд
CREATE TABLE menu_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category_id INT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    weight INT, -- в граммах
    calories INT,
    image_url VARCHAR(255),
    ingredients TEXT,
    is_available BOOLEAN DEFAULT TRUE,
    is_popular BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES menu_categories(id) ON DELETE SET NULL
);

-- Таблица заказов
CREATE TABLE orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_address TEXT,
    items JSON NOT NULL, -- JSON с информацией о заказанных блюдах
    total DECIMAL(10, 2) NOT NULL,
    status ENUM('new', 'processing', 'cooking', 'delivering', 'completed', 'cancelled') DEFAULT 'new',
    payment_method ENUM('cash', 'card', 'online') DEFAULT 'cash',
    payment_status ENUM('pending', 'paid', 'refunded') DEFAULT 'pending',
    notes TEXT,
    delivery_time TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Таблица продуктов (инвентарь)
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50),
    quantity DECIMAL(10, 3) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    min_quantity DECIMAL(10, 3) NOT NULL,
    supplier VARCHAR(100),
    last_delivery_date DATE,
    next_delivery_date DATE,
    price DECIMAL(10, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Таблица транзакций инвентаря
CREATE TABLE inventory_transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    type ENUM('in', 'out', 'adjustment') NOT NULL,
    quantity DECIMAL(10, 3) NOT NULL,
    reason VARCHAR(255),
    reference_id INT, -- ID заказа или другой сущности
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Вставка начальных данных

-- Администратор
INSERT INTO users (name, email, password, role) VALUES
('Администратор', 'admin@sushibar.ru', '$2a$10$YourHashedPasswordHere', 'admin');

-- Категории меню
INSERT INTO menu_categories (name, description, display_order) VALUES
('Суши', 'Традиционные японские суши', 1),
('Роллы', 'Различные виды роллов', 2),
('Сашими', 'Свежая нарезанная рыба', 3),
('Супы', 'Японские супы', 4),
('Горячие блюда', 'Теплые блюда', 5),
('Напитки', 'Напитки и чай', 6);

-- Примеры блюд
INSERT INTO menu_items (category_id, name, description, price, weight, calories, is_popular) VALUES
(1, 'Нигири с лососем', 'Суши с ломтиком свежего лосося', 150, 50, 120, TRUE),
(2, 'Филадельфия', 'Роллы с лососем и сливочным сыром', 350, 250, 320, TRUE),
(2, 'Калифорния', 'Роллы с крабом и авокадо', 320, 230, 280, TRUE),
(3, 'Сашими из тунца', 'Тонко нарезанный свежий тунец', 450, 150, 180, FALSE),
(4, 'Мисо суп', 'Традиционный японский суп', 120, 200, 90, TRUE),
(5, 'Темпура', 'Креветки в хрустящем кляре', 290, 180, 250, FALSE),
(6, 'Зеленый чай', 'Натуральный зеленый чай', 80, 250, 5, TRUE);

-- Сотрудники
INSERT INTO employees (name, email, phone, position, salary, hire_date, status) VALUES
('Иван Петров', 'ivan@sushibar.ru', '+79991234567', 'chef', 50000, '2023-01-15', 'active'),
('Мария Сидорова', 'maria@sushibar.ru', '+79991234568', 'waiter', 35000, '2023-02-20', 'active'),
('Алексей Иванов', 'alexey@sushibar.ru', '+79991234569', 'manager', 60000, '2022-11-10', 'active');

-- Продукты
INSERT INTO products (name, category, quantity, unit, min_quantity, supplier) VALUES
('Лосось', 'рыба', 15.5, 'kg', 5.0, 'Рыбный мир'),
('Рис для суши', 'крупы', 50.0, 'kg', 20.0, 'Азия Фуд'),
('Нори', 'водоросли', 200.0, 'шт', 50.0, 'Морепродукты'),
('Васаби', 'соусы', 5.2, 'kg', 2.0, 'Япония Трейд');

-- Создание индексов для оптимизации
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_menu_items_category ON menu_items(category_id);
CREATE INDEX idx_products_category ON products(category);

-- Создание пользователя для приложения
CREATE USER IF NOT EXISTS 'sushiadmin'@'%' IDENTIFIED BY 'sushipass123';
GRANT ALL PRIVILEGES ON sushibar_db.* TO 'sushiadmin'@'%';
FLUSH PRIVILEGES;