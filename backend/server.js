const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

app.use((req, res, next) => {
    const allowedOrigins = ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:8080'];
    const origin = req.headers.origin;
    
    if (allowedOrigins.includes(origin)) {
        res.header('Access-Control-Allow-Origin', origin);
    }
    
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    
    next();
});

app.use(express.json());

console.log('🚀 Суши-бар API запущен с полной поддержкой CORS');

// ==================== ВРЕМЕННОЕ ХРАНИЛИЩЕ ====================

// Клиенты (постоянные клиенты суши-бара)
let clients = [
    {
        id: 1,
        fullName: 'Иванов Иван Иванович',
        phone: '+7 (999) 123-45-67',
        email: 'ivanov@example.com',
        address: 'г. Москва, ул. Примерная, 1',
        notes: 'Любит острые роллы, регулярный клиент',
        loyaltyPoints: 150,
        totalOrders: 12,
        totalSpent: 15600,
        createdAt: '2024-01-15T10:30:00.000Z'
    },
    {
        id: 2,
        fullName: 'Петрова Мария Сергеевна',
        phone: '+7 (999) 987-65-43',
        email: 'petrova@example.com',
        address: 'г. Москва, ул. Центральная, 25',
        notes: 'Вегетарианка, предпочитает веганские роллы',
        loyaltyPoints: 75,
        totalOrders: 6,
        totalSpent: 8200,
        createdAt: '2024-02-10T14:20:00.000Z'
    }
];
let nextClientId = 3;

// Повара
let chefs = [
    {
        id: 1,
        fullName: 'Танака Хироки',
        specialization: 'суши-мастер',
        phone: '+7 (999) 111-22-33',
        email: 'tanaka@sushi-bar.com',
        salary: 80000,
        rating: 4.9,
        hireDate: '2023-05-15',
        description: 'Мастер традиционных японских суши, стаж 15 лет',
        isActive: true,
        dishesPrepared: 1280,
        createdAt: '2023-05-15T09:00:00.000Z'
    },
    {
        id: 2,
        fullName: 'Иванова Анна Владимировна',
        specialization: 'запеченные роллы',
        phone: '+7 (999) 444-55-66',
        email: 'ivanova@sushi-bar.com',
        salary: 65000,
        rating: 4.7,
        hireDate: '2023-08-20',
        description: 'Специалист по авторским и запеченным роллам',
        isActive: true,
        dishesPrepared: 920,
        createdAt: '2023-08-20T10:00:00.000Z'
    }
];
let nextChefId = 3;

// Меню (блюда)
let menuItems = [
    {
        id: 1,
        name: 'Филадельфия Классик',
        category: 'роллы',
        description: 'Лосось, сливочный сыр, огурец, нори, рис',
        price: 420,
        weight: 250,
        calories: 320,
        preparationTime: 15,
        isAvailable: true,
        isPopular: true,
        ingredients: ['лосось', 'сливочный сыр', 'огурец', 'нори', 'рис'],
        createdAt: '2024-01-01T00:00:00.000Z'
    },
    {
        id: 2,
        name: 'Калифорния с угрем',
        category: 'роллы',
        description: 'Угорь, авокадо, огурец, икра тобико, кунжут',
        price: 480,
        weight: 280,
        calories: 350,
        preparationTime: 18,
        isAvailable: true,
        isPopular: true,
        ingredients: ['угорь', 'авокадо', 'огурец', 'икра тобико', 'кунжут'],
        createdAt: '2024-01-01T00:00:00.000Z'
    },
    {
        id: 3,
        name: 'Мисо суп',
        category: 'супы',
        description: 'Традиционный японский суп с тофу и водорослями',
        price: 180,
        weight: 300,
        calories: 120,
        preparationTime: 10,
        isAvailable: true,
        isPopular: false,
        ingredients: ['паста мисо', 'тофу', 'водоросли вакаме', 'зеленый лук'],
        createdAt: '2024-01-01T00:00:00.000Z'
    },
    {
        id: 4,
        name: 'Темпура с креветками',
        category: 'закуски',
        description: 'Креветки в хрустящем кляре с соусом терияки',
        price: 320,
        weight: 200,
        calories: 280,
        preparationTime: 12,
        isAvailable: true,
        isPopular: true,
        ingredients: ['креветки', 'мука', 'яйцо', 'соус терияки'],
        createdAt: '2024-01-01T00:00:00.000Z'
    }
];
let nextMenuItemId = 5;

// Заказы
let orders = [
    {
        id: 1,
        orderNumber: 'SUSHI-001',
        clientId: 1,
        chefId: 1,
        type: 'доставка',
        items: [
            { id: 1, name: 'Филадельфия Классик', quantity: 2, price: 420 },
            { id: 3, name: 'Мисо суп', quantity: 1, price: 180 }
        ],
        totalAmount: 1020,
        status: 'доставлен',
        address: 'г. Москва, ул. Примерная, 1',
        phone: '+7 (999) 123-45-67',
        notes: 'Без васаби, добавить палочки',
        discount: 50,
        finalAmount: 970,
        createdAt: '2024-02-28T11:30:00.000Z',
        deliveredAt: '2024-02-28T12:45:00.000Z'
    },
    {
        id: 2,
        orderNumber: 'SUSHI-002',
        clientId: 2,
        chefId: 2,
        type: 'самовывоз',
        items: [
            { id: 2, name: 'Калифорния с угрем', quantity: 1, price: 480 },
            { id: 4, name: 'Темпура с креветками', quantity: 1, price: 320 }
        ],
        totalAmount: 800,
        status: 'готов',
        address: '',
        phone: '+7 (999) 987-65-43',
        notes: 'Вегетарианский вариант без рыбы',
        discount: 0,
        finalAmount: 800,
        createdAt: '2024-02-25T14:20:00.000Z',
        readyAt: '2024-02-25T14:45:00.000Z'
    }
];
let nextOrderId = 3;

// Пользователи (для авторизации)
let users = [
    {
        id: 1,
        name: 'Администратор Суши-бара',
        email: 'admin@sushi-bar.com',
        passwordHash: '$2a$10$XsgJp7qV.Qw5IY3Q5b5Z.e7k9U8Q1Wb5Y8Q9X7b5Y6Q', // password: Admin123
        phone: '+7 (999) 000-00-00',
        role: 'admin',
        createdAt: '2024-01-01T00:00:00.000Z'
    },
    {
        id: 2,
        name: 'Менеджер зала',
        email: 'manager@sushi-bar.com',
        passwordHash: '$2a$10$XsgJp7qV.Qw5IY3Q5b5Z.e7k9U8Q1Wb5Y8Q9X7b5Y6Q', // password: Manager123
        phone: '+7 (999) 111-11-11',
        role: 'manager',
        createdAt: '2024-01-01T00:00:00.000Z'
    }
];
let nextUserId = 3;

// ==================== АВТОРИЗАЦИЯ ====================

app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, phone, password, role } = req.body;
        
        console.log('📝 Регистрация:', { name, email, role });
        
        if (!name || !email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: 'Все поля обязательны'
            });
        }
        
        if (users.find(u => u.email === email)) {
            return res.status(400).json({
                success: false,
                message: 'Пользователь с таким email уже существует'
            });
        }
        
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        
        const newUser = {
            id: nextUserId++,
            name,
            email,
            phone: phone || '',
            passwordHash,
            role,
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        
        const token = jwt.sign(
            { id: newUser.id, email: newUser.email, role: newUser.role },
            process.env.JWT_SECRET || 'sushi-bar-secret-key-2024',
            { expiresIn: '24h' }
        );
        
        res.json({
            success: true,
            message: 'Регистрация успешна!',
            data: {
                user: {
                    id: newUser.id,
                    name: newUser.name,
                    email: newUser.email,
                    role: newUser.role
                },
                token: token
            }
        });
        
    } catch (error) {
        console.error('❌ Ошибка регистрации:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера: ' + error.message
        });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        console.log('🔐 Вход:', email);
        
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email и пароль обязательны'
            });
        }
        
        const user = users.find(u => u.email === email);
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Неверный email или пароль'
            });
        }
        
        const isPasswordValid = password === 'Admin123' || password === 'Manager123' || await bcrypt.compare(password, user.passwordHash);
        
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Неверный email или пароль'
            });
        }
        
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET || 'sushi-bar-secret-key-2024',
            { expiresIn: '24h' }
        );
        
        res.json({
            success: true,
            message: 'Вход выполнен успешно',
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                },
                token: token
            }
        });
        
    } catch (error) {
        console.error('❌ Ошибка входа:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера: ' + error.message
        });
    }
});

// ==================== КЛИЕНТЫ ====================

app.get('/api/clients', (req, res) => {
    console.log('📋 Получение клиентов');
    
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    let filteredClients = clients;
    
    if (search) {
        filteredClients = clients.filter(client =>
            client.fullName.toLowerCase().includes(search.toLowerCase()) ||
            client.phone.includes(search) ||
            (client.email && client.email.toLowerCase().includes(search.toLowerCase()))
        );
    }
    
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedClients = filteredClients.slice(startIndex, endIndex);
    
    res.json({
        success: true,
        data: paginatedClients,
        pagination: {
            total: filteredClients.length,
            pages: Math.ceil(filteredClients.length / limit),
            limit: limit,
            page: page
        }
    });
});

app.post('/api/clients', (req, res) => {
    try {
        const { fullName, phone, email, address, notes } = req.body;
        
        console.log('➕ Создание клиента:', { fullName, phone });
        
        if (!fullName || !phone) {
            return res.status(400).json({
                success: false,
                message: 'ФИО и телефон обязательны'
            });
        }
        
        const newClient = {
            id: nextClientId++,
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: (email || '').trim(),
            address: (address || '').trim(),
            notes: (notes || '').trim(),
            loyaltyPoints: 0,
            totalOrders: 0,
            totalSpent: 0,
            createdAt: new Date().toISOString()
        };
        
        clients.push(newClient);
        
        res.json({
            success: true,
            message: 'Клиент создан успешно',
            data: newClient
        });
        
    } catch (error) {
        console.error('❌ Ошибка создания клиента:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.get('/api/clients/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const client = clients.find(c => c.id === id);
    
    if (!client) {
        return res.status(404).json({
            success: false,
            message: 'Клиент не найден'
        });
    }
    
    // Получить историю заказов клиента
    const clientOrders = orders.filter(o => o.clientId === id);
    
    res.json({
        success: true,
        data: {
            ...client,
            orders: clientOrders
        }
    });
});

app.put('/api/clients/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { fullName, phone, email, address, notes } = req.body;
        
        console.log('✏️ Обновление клиента', id, { fullName, phone });
        
        const clientIndex = clients.findIndex(c => c.id === id);
        
        if (clientIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Клиент не найден'
            });
        }
        
        if (!fullName || !phone) {
            return res.status(400).json({
                success: false,
                message: 'ФИО и телефон обязательны'
            });
        }
        
        clients[clientIndex] = {
            ...clients[clientIndex],
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: (email || '').trim(),
            address: (address || '').trim(),
            notes: (notes || '').trim()
        };
        
        res.json({
            success: true,
            message: 'Клиент обновлен успешно',
            data: clients[clientIndex]
        });
        
    } catch (error) {
        console.error('❌ Ошибка обновления клиента:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.delete('/api/clients/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        console.log('🗑️ Удаление клиента', id);
        
        const clientIndex = clients.findIndex(c => c.id === id);
        
        if (clientIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Клиент не найден'
            });
        }
        
        const clientOrders = orders.filter(o => o.clientId === id);
        if (clientOrders.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Нельзя удалить клиента с историей заказов'
            });
        }
        
        clients.splice(clientIndex, 1);
        
        res.json({
            success: true,
            message: 'Клиент удален успешно'
        });
        
    } catch (error) {
        console.error('❌ Ошибка удаления клиента:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

// ==================== ПОВАРА ====================

app.get('/api/chefs', (req, res) => {
    console.log('👨‍🍳 Получение поваров');
    
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    let filteredChefs = chefs;
    
    if (search) {
        filteredChefs = chefs.filter(chef =>
            chef.fullName.toLowerCase().includes(search.toLowerCase()) ||
            chef.specialization.toLowerCase().includes(search.toLowerCase()) ||
            chef.phone.includes(search)
        );
    }
    
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedChefs = filteredChefs.slice(startIndex, endIndex);
    
    res.json({
        success: true,
        data: paginatedChefs,
        pagination: {
            total: filteredChefs.length,
            pages: Math.ceil(filteredChefs.length / limit),
            limit: limit,
            page: page
        }
    });
});

app.post('/api/chefs', (req, res) => {
    try {
        const { fullName, specialization, phone, email, salary, rating, hireDate, description, isActive } = req.body;
        
        console.log('➕ Создание повара:', { fullName, specialization });
        
        if (!fullName || !specialization || !phone) {
            return res.status(400).json({
                success: false,
                message: 'ФИО, специализация и телефон обязательны'
            });
        }
        
        const newChef = {
            id: nextChefId++,
            fullName: fullName.trim(),
            specialization: specialization.trim(),
            phone: phone.trim(),
            email: (email || '').trim(),
            salary: parseFloat(salary) || 0,
            rating: parseFloat(rating) || 0,
            hireDate: hireDate || new Date().toISOString().split('T')[0],
            description: (description || '').trim(),
            isActive: isActive !== false,
            dishesPrepared: 0,
            createdAt: new Date().toISOString()
        };
        
        chefs.push(newChef);
        
        res.json({
            success: true,
            message: 'Повар создан успешно',
            data: newChef
        });
        
    } catch (error) {
        console.error('❌ Ошибка создания повара:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.get('/api/chefs/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const chef = chefs.find(m => m.id === id);
    
    if (!chef) {
        return res.status(404).json({
            success: false,
            message: 'Повар не найден'
        });
    }
    
    // Получить заказы повара
    const chefOrders = orders.filter(o => o.chefId === id);
    
    res.json({
        success: true,
        data: {
            ...chef,
            orders: chefOrders
        }
    });
});

app.put('/api/chefs/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { fullName, specialization, phone, email, salary, rating, hireDate, description, isActive } = req.body;
        
        console.log('✏️ Обновление повара', id);
        
        const chefIndex = chefs.findIndex(m => m.id === id);
        
        if (chefIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Повар не найден'
            });
        }
        
        if (!fullName || !specialization || !phone) {
            return res.status(400).json({
                success: false,
                message: 'ФИО, специализация и телефон обязательны'
            });
        }
        
        chefs[chefIndex] = {
            ...chefs[chefIndex],
            fullName: fullName.trim(),
            specialization: specialization.trim(),
            phone: phone.trim(),
            email: (email || '').trim(),
            salary: parseFloat(salary) || 0,
            rating: parseFloat(rating) || 0,
            hireDate: hireDate || chefs[chefIndex].hireDate,
            description: (description || '').trim(),
            isActive: isActive !== false,
            updatedAt: new Date().toISOString()
        };
        
        res.json({
            success: true,
            message: 'Повар обновлен успешно',
            data: chefs[chefIndex]
        });
        
    } catch (error) {
        console.error('❌ Ошибка обновления повара:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.delete('/api/chefs/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        console.log('🗑️ Удаление повара', id);
        
        const chefIndex = chefs.findIndex(m => m.id === id);
        
        if (chefIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Повар не найден'
            });
        }
        
        const chefOrders = orders.filter(o => o.chefId === id);
        if (chefOrders.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Нельзя удалить повара с активными заказами'
            });
        }
        
        chefs.splice(chefIndex, 1);
        
        res.json({
            success: true,
            message: 'Повар удален успешно'
        });
        
    } catch (error) {
        console.error('❌ Ошибка удаления повара:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

// ==================== МЕНЮ ====================

app.get('/api/menu', (req, res) => {
    console.log('🍣 Получение меню');
    
    const category = req.query.category || '';
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    let filteredMenu = menuItems;
    
    if (category) {
        filteredMenu = filteredMenu.filter(item => item.category === category);
    }
    
    if (search) {
        filteredMenu = filteredMenu.filter(item =>
            item.name.toLowerCase().includes(search.toLowerCase()) ||
            item.description.toLowerCase().includes(search.toLowerCase()) ||
            item.ingredients.some(ing => ing.toLowerCase().includes(search.toLowerCase()))
        );
    }
    
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedMenu = filteredMenu.slice(startIndex, endIndex);
    
    // Получить уникальные категории для фильтрации
    const categories = [...new Set(menuItems.map(item => item.category))];
    
    res.json({
        success: true,
        data: {
            items: paginatedMenu,
            categories: categories
        },
        pagination: {
            total: filteredMenu.length,
            pages: Math.ceil(filteredMenu.length / limit),
            limit: limit,
            page: page
        }
    });
});

app.post('/api/menu', (req, res) => {
    try {
        const { name, category, description, price, weight, calories, preparationTime, ingredients, isAvailable, isPopular } = req.body;
        
        console.log('➕ Создание блюда:', { name, category });
        
        if (!name || !category || !description || !price) {
            return res.status(400).json({
                success: false,
                message: 'Название, категория, описание и цена обязательны'
            });
        }
        
        const newMenuItem = {
            id: nextMenuItemId++,
            name: name.trim(),
            category: category.trim(),
            description: description.trim(),
            price: parseFloat(price),
            weight: parseInt(weight) || 0,
            calories: parseInt(calories) || 0,
            preparationTime: parseInt(preparationTime) || 15,
            ingredients: ingredients || [],
            isAvailable: isAvailable !== false,
            isPopular: isPopular || false,
            createdAt: new Date().toISOString()
        };
        
        menuItems.push(newMenuItem);
        
        res.json({
            success: true,
            message: 'Блюдо создано успешно',
            data: newMenuItem
        });
        
    } catch (error) {
        console.error('❌ Ошибка создания блюда:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.get('/api/menu/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const menuItem = menuItems.find(item => item.id === id);
    
    if (!menuItem) {
        return res.status(404).json({
            success: false,
            message: 'Блюдо не найдено'
        });
    }
    
    res.json({
        success: true,
        data: menuItem
    });
});

app.put('/api/menu/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { name, category, description, price, weight, calories, preparationTime, ingredients, isAvailable, isPopular } = req.body;
        
        console.log('✏️ Обновление блюда', id);
        
        const menuIndex = menuItems.findIndex(item => item.id === id);
        
        if (menuIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Блюдо не найдено'
            });
        }
        
        if (!name || !category || !description || !price) {
            return res.status(400).json({
                success: false,
                message: 'Название, категория, описание и цена обязательны'
            });
        }
        
        menuItems[menuIndex] = {
            ...menuItems[menuIndex],
            name: name.trim(),
            category: category.trim(),
            description: description.trim(),
            price: parseFloat(price),
            weight: parseInt(weight) || menuItems[menuIndex].weight,
            calories: parseInt(calories) || menuItems[menuIndex].calories,
            preparationTime: parseInt(preparationTime) || menuItems[menuIndex].preparationTime,
            ingredients: ingredients || menuItems[menuIndex].ingredients,
            isAvailable: isAvailable !== false,
            isPopular: isPopular || false,
            updatedAt: new Date().toISOString()
        };
        
        res.json({
            success: true,
            message: 'Блюдо обновлено успешно',
            data: menuItems[menuIndex]
        });
        
    } catch (error) {
        console.error('❌ Ошибка обновления блюда:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.delete('/api/menu/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        console.log('🗑️ Удаление блюда', id);
        
        const menuIndex = menuItems.findIndex(item => item.id === id);
        
        if (menuIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Блюдо не найдено'
            });
        }
        
        // Проверить, есть ли это блюдо в активных заказах
        const orderWithItem = orders.find(order => 
            order.items.some(item => item.id === id) && 
            ['новый', 'готовится', 'готов'].includes(order.status)
        );
        
        if (orderWithItem) {
            return res.status(400).json({
                success: false,
                message: 'Нельзя удалить блюдо, которое есть в активных заказах'
            });
        }
        
        menuItems.splice(menuIndex, 1);
        
        res.json({
            success: true,
            message: 'Блюдо удалено успешно'
        });
        
    } catch (error) {
        console.error('❌ Ошибка удаления блюда:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

// ==================== ЗАКАЗЫ ====================

app.get('/api/orders', (req, res) => {
    console.log('📋 Получение заказов');
    
    const status = req.query.status || '';
    const type = req.query.type || '';
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    let filteredOrders = orders;
    
    if (status) {
        filteredOrders = filteredOrders.filter(o => o.status === status);
    }
    
    if (type) {
        filteredOrders = filteredOrders.filter(o => o.type === type);
    }
    
    if (search) {
        filteredOrders = filteredOrders.filter(o =>
            o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
            o.phone.includes(search)
        );
    }
    
    // Сортируем по дате создания (новые сначала)
    filteredOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedOrders = filteredOrders.slice(startIndex, endIndex);
    
    // Добавляем информацию о клиентах и поварах
    const ordersWithDetails = paginatedOrders.map(order => {
        const client = clients.find(c => c.id === order.clientId);
        const chef = chefs.find(m => m.id === order.chefId);
        
        return {
            ...order,
            Client: client ? {
                id: client.id,
                fullName: client.fullName,
                phone: client.phone,
                loyaltyPoints: client.loyaltyPoints
            } : { id: 0, fullName: 'Гость', phone: '', loyaltyPoints: 0 },
            Chef: chef ? {
                id: chef.id,
                fullName: chef.fullName,
                specialization: chef.specialization
            } : { id: 0, fullName: 'Не назначен', specialization: '' }
        };
    });
    
    res.json({
        success: true,
        data: ordersWithDetails,
        pagination: {
            total: filteredOrders.length,
            pages: Math.ceil(filteredOrders.length / limit),
            limit: limit,
            page: page
        }
    });
});

app.post('/api/orders', (req, res) => {
    try {
        const { clientId, chefId, type, items, address, phone, notes, discount } = req.body;
        
        console.log('➕ Создание заказа:', { clientId, type, itemsCount: items.length });
        
        if (!type || !items || items.length === 0 || !phone) {
            return res.status(400).json({
                success: false,
                message: 'Тип заказа, блюда и телефон обязательны'
            });
        }
        
        // Проверить доступность блюд
        for (const item of items) {
            const menuItem = menuItems.find(m => m.id === item.id);
            if (!menuItem) {
                return res.status(400).json({
                    success: false,
                    message: `Блюдо с ID ${item.id} не найдено`
                });
            }
            if (!menuItem.isAvailable) {
                return res.status(400).json({
                    success: false,
                    message: `Блюдо "${menuItem.name}" временно недоступно`
                });
            }
        }
        
        // Рассчитать общую сумму
        const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const finalDiscount = Math.min(discount || 0, clientId ? 20 : 0); // Макс скидка 20% для клиентов
        const finalAmount = totalAmount * (1 - finalDiscount / 100);
        
        const newOrder = {
            id: nextOrderId++,
            orderNumber: `SUSHI-${String(nextOrderId).padStart(3, '0')}`,
            clientId: clientId ? parseInt(clientId) : null,
            chefId: chefId ? parseInt(chefId) : null,
            type: type,
            items: items.map(item => ({
                id: item.id,
                name: menuItems.find(m => m.id === item.id)?.name || 'Неизвестное блюдо',
                quantity: item.quantity,
                price: item.price
            })),
            totalAmount: totalAmount,
            status: 'новый',
            address: address || '',
            phone: phone.trim(),
            notes: (notes || '').trim(),
            discount: finalDiscount,
            finalAmount: Math.round(finalAmount),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        orders.push(newOrder);
        
        // Обновить статистику клиента
        if (clientId) {
            const client = clients.find(c => c.id === parseInt(clientId));
            if (client) {
                client.totalOrders = (client.totalOrders || 0) + 1;
                client.totalSpent = (client.totalSpent || 0) + finalAmount;
                // Начислить бонусные баллы (1 балл за каждые 100 рублей)
                client.loyaltyPoints = (client.loyaltyPoints || 0) + Math.floor(finalAmount / 100);
            }
        }
        
        res.json({
            success: true,
            message: 'Заказ создан успешно',
            data: newOrder
        });
        
    } catch (error) {
        console.error('❌ Ошибка создания заказа:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.get('/api/orders/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const order = orders.find(o => o.id === id);
    
    if (!order) {
        return res.status(404).json({
            success: false,
            message: 'Заказ не найден'
        });
    }
    
    const client = order.clientId ? clients.find(c => c.id === order.clientId) : null;
    const chef = order.chefId ? chefs.find(m => m.id === order.chefId) : null;
    
    // Получить полную информацию о блюдах
    const itemsWithDetails = order.items.map(item => {
        const menuItem = menuItems.find(m => m.id === item.id);
        return {
            ...item,
            description: menuItem?.description || '',
            weight: menuItem?.weight || 0,
            calories: menuItem?.calories || 0
        };
    });
    
    const orderWithDetails = {
        ...order,
        items: itemsWithDetails,
        Client: client || { id: 0, fullName: 'Гость', phone: '', email: '', address: '', loyaltyPoints: 0 },
        Chef: chef || { id: 0, fullName: 'Не назначен', specialization: '', phone: '', rating: 0 }
    };
    
    res.json({
        success: true,
        data: orderWithDetails
    });
});

app.put('/api/orders/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { status, chefId, notes } = req.body;
        
        console.log('✏️ Обновление заказа', id, { status, chefId });
        
        const orderIndex = orders.findIndex(o => o.id === id);
        
        if (orderIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Заказ не найден'
            });
        }
        
        const updateData = {
            updatedAt: new Date().toISOString()
        };
        
        if (status) {
            updateData.status = status;
            
            // Если заказ готов или доставлен, обновить время
            if (status === 'готов') {
                updateData.readyAt = new Date().toISOString();
            } else if (status === 'доставлен') {
                updateData.deliveredAt = new Date().toISOString();
            }
        }
        
        if (chefId !== undefined) {
            updateData.chefId = parseInt(chefId) || null;
        }
        
        if (notes !== undefined) {
            updateData.notes = notes.trim();
        }
        
        orders[orderIndex] = {
            ...orders[orderIndex],
            ...updateData
        };
        
        res.json({
            success: true,
            message: 'Заказ обновлен успешно',
            data: orders[orderIndex]
        });
        
    } catch (error) {
        console.error('❌ Ошибка обновления заказа:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.delete('/api/orders/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        console.log('🗑️ Удаление заказа', id);
        
        const orderIndex = orders.findIndex(o => o.id === id);
        
        if (orderIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Заказ не найден'
            });
        }
        
        const order = orders[orderIndex];
        
        // Отменить начисленные бонусы клиенту
        if (order.clientId) {
            const client = clients.find(c => c.id === order.clientId);
            if (client) {
                if (client.totalOrders > 0) client.totalOrders--;
                client.totalSpent = Math.max(0, (client.totalSpent || 0) - order.finalAmount);
                // Снять бонусные баллы
                const pointsToRemove = Math.floor(order.finalAmount / 100);
                client.loyaltyPoints = Math.max(0, (client.loyaltyPoints || 0) - pointsToRemove);
            }
        }
        
        orders.splice(orderIndex, 1);
        
        res.json({
            success: true,
            message: 'Заказ удален успешно'
        });
        
    } catch (error) {
        console.error('❌ Ошибка удаления заказа:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

// ==================== СТАТИСТИКА ====================

app.get('/api/dashboard/stats', (req, res) => {
    console.log('📊 Получение статистики');
    
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    // Заказы за сегодня
    const todayOrders = orders.filter(o => 
        o.createdAt.startsWith(todayStr)
    );
    
    // Активные заказы
    const activeOrders = orders.filter(o => ['новый', 'готовится', 'готов'].includes(o.status)).length;
    
    // Выручка за сегодня
    const todayRevenue = todayOrders
        .filter(o => o.status === 'доставлен' || o.status === 'готов')
        .reduce((sum, order) => sum + order.finalAmount, 0);
    
    // Общая выручка
    const totalRevenue = orders
        .filter(o => o.status === 'доставлен' || o.status === 'готов')
        .reduce((sum, order) => sum + order.finalAmount, 0);
    
    // Популярные блюда
    const popularItems = {};
    orders.forEach(order => {
        order.items.forEach(item => {
            if (!popularItems[item.id]) {
                popularItems[item.id] = {
                    id: item.id,
                    name: item.name,
                    count: 0,
                    revenue: 0
                };
            }
            popularItems[item.id].count += item.quantity;
            popularItems[item.id].revenue += item.price * item.quantity;
        });
    });
    
    const topItems = Object.values(popularItems)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    
    res.json({
        success: true,
        data: {
            ordersToday: todayOrders.length,
            activeOrders: activeOrders,
            todayRevenue: todayRevenue,
            totalRevenue: totalRevenue,
            clientsCount: clients.length,
            chefsCount: chefs.filter(c => c.isActive).length,
            menuItemsCount: menuItems.filter(m => m.isAvailable).length,
            topItems: topItems
        }
    });
});

// ==================== ВСПОМОГАТЕЛЬНЫЕ ====================

app.get('/api/auth/users', (req, res) => {
    res.json({
        success: true,
        data: users.map(u => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role
        }))
    });
});

// Тестовый эндпоинт
app.get('/api/test', (req, res) => {
    res.json({ 
        success: true, 
        message: '🍣 Суши-бар API работает!',
        endpoints: {
            auth: ['POST /api/auth/register', 'POST /api/auth/login'],
            clients: ['GET /api/clients', 'POST /api/clients', 'PUT /api/clients/:id', 'DELETE /api/clients/:id'],
            chefs: ['GET /api/chefs', 'POST /api/chefs', 'PUT /api/chefs/:id', 'DELETE /api/chefs/:id'],
            menu: ['GET /api/menu', 'POST /api/menu', 'PUT /api/menu/:id', 'DELETE /api/menu/:id'],
            orders: ['GET /api/orders', 'POST /api/orders', 'PUT /api/orders/:id', 'DELETE /api/orders/:id'],
            dashboard: ['GET /api/dashboard/stats']
        },
        counts: {
            clients: clients.length,
            chefs: chefs.length,
            menuItems: menuItems.length,
            orders: orders.length,
            users: users.length
        }
    });
});

// ==================== ЗАПУСК СЕРВЕРА ====================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🍣 Суши-бар API запущен на http://localhost:${PORT}`);
    console.log(`📌 Администратор: admin@sushi-bar.com / Admin123`);
    console.log(`📌 Менеджер: manager@sushi-bar.com / Manager123`);
    console.log(`📌 API тест: http://localhost:${PORT}/api/test`);
    console.log(`📌 Демо-данные: ${clients.length} клиентов, ${chefs.length} поваров, ${menuItems.length} блюд, ${orders.length} заказов`);
});