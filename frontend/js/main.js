// main.js
// Общие функции и утилиты для всего приложения

// Конфигурация API
const API_CONFIG = {
    BASE_URL: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:3000/api'
        : '/api',
    ENDPOINTS: {
        AUTH: {
            LOGIN: '/auth/login',
            REGISTER: '/auth/register',
            LOGOUT: '/auth/logout',
            PROFILE: '/auth/profile'
        },
        EMPLOYEES: '/employees',
        MENU: '/menu',
        ORDERS: '/orders',
        PRODUCTS: '/products'
    }
};

// Утилиты для работы с хранилищем
const Storage = {
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Ошибка сохранения в localStorage:', error);
            Notify.error('Ошибка сохранения данных');
            return false;
        }
    },

    get(key) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (error) {
            console.error('Ошибка чтения из localStorage:', error);
            return null;
        }
    },

    getString(key) {
        try {
            return localStorage.getItem(key);
        } catch (error) {
            console.error('Ошибка чтения строки из localStorage:', error);
            return null;
        }
    },

    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Ошибка удаления из localStorage:', error);
            return false;
        }
    },

    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Ошибка очистки localStorage:', error);
            return false;
        }
    }
};

// Управление аутентификацией
const Auth = {
    isAuthenticated() {
        const token = Storage.get('auth_token');
        const user = Storage.get('user');
        return !!(token && user);
    },

    getUser() {
        return Storage.get('user');
    },

    async checkAuth() {
        try {
            const authLink = document.getElementById('auth-link');
            const dashboardLink = document.getElementById('dashboard-link');
            const userNameSpan = document.getElementById('user-name-display');
            
            if (this.isAuthenticated()) {
                const user = this.getUser();
                console.log('Пользователь аутентифицирован:', user);
                
                if (authLink) {
                    authLink.innerHTML = `<i class="fas fa-user"></i> ${user?.name || 'Профиль'}`;
                    authLink.href = "profile.html";
                }
                if (dashboardLink) {
                    dashboardLink.style.display = 'block';
                }
                if (userNameSpan) {
                    userNameSpan.textContent = user?.name || 'Пользователь';
                }
            } else {
                if (authLink) {
                    authLink.innerHTML = '<i class="fas fa-user"></i> Войти';
                    authLink.href = "auth.html";
                }
                if (dashboardLink) {
                    dashboardLink.style.display = 'none';
                }
                if (userNameSpan) {
                    userNameSpan.textContent = 'Гость';
                }
            }
        } catch (error) {
            console.error('Ошибка проверки аутентификации:', error);
        }
    },

    logout() {
        Storage.remove('auth_token');
        Storage.remove('user');
        Storage.remove('remember_me');
        this.checkAuth();
        Notify.success('Вы успешно вышли из системы');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }
};

// Уведомления
class NotificationManager {
    constructor() {
        this.notificationEl = document.getElementById('notification');
        if (!this.notificationEl) {
            this.notificationEl = document.createElement('div');
            this.notificationEl.id = 'notification';
            this.notificationEl.className = 'notification';
            document.body.appendChild(this.notificationEl);
        }
    }

    show(message, type = 'info', duration = 3000) {
        this.notificationEl.textContent = message;
        this.notificationEl.className = `notification ${type} show`;
        
        setTimeout(() => {
            this.notificationEl.classList.remove('show');
        }, duration);
    }

    success(message, duration = 3000) {
        this.show(message, 'success', duration);
    }

    error(message, duration = 5000) {
        this.show(message, 'error', duration);
    }

    warning(message, duration = 4000) {
        this.show(message, 'warning', duration);
    }
}

const Notify = new NotificationManager();

// API клиент с улучшенной обработкой ошибок
class ApiClient {
    constructor() {
        this.baseUrl = API_CONFIG.BASE_URL;
        this.isBackendAvailable = false;
        this.checkBackendAvailability();
    }

    async checkBackendAvailability() {
        try {
            // Простой запрос для проверки доступности бэкенда
            const response = await fetch(`${this.baseUrl}/health`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                },
                timeout: 3000
            }).catch(() => null);
            
            this.isBackendAvailable = response && response.ok;
        } catch (error) {
            this.isBackendAvailable = false;
        }
    }

    async request(endpoint, options = {}) {
        // Если бэкенд недоступен, используем моковые данные
        if (!this.isBackendAvailable) {
            console.warn('Бэкенд недоступен, используем моковые данные');
            return this.getMockData(endpoint, options);
        }

        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...options.headers
        };

        const token = Storage.get('auth_token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            // Добавляем timeout для запроса
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);
            
            const response = await fetch(url, {
                ...options,
                headers,
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            // Проверяем, что ответ - JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                throw new Error('Сервер вернул не JSON ответ');
            }

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    Auth.logout();
                    Notify.error('Сессия истекла. Пожалуйста, войдите снова.');
                }
                throw new Error(data.message || `Ошибка ${response.status}: ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('API Error:', error.message);
            
            // Если ошибка не связана с аутентификацией, показываем сообщение
            if (!error.message.includes('401')) {
                Notify.warning('Сервер временно недоступен. Используем демо-данные.');
            }
            
            // Возвращаем моковые данные при ошибке
            return this.getMockData(endpoint, options);
        }
    }

    // Методы для конкретных endpoints
    async get(endpoint, params = {}) {
        const query = new URLSearchParams(params).toString();
        const url = query ? `${endpoint}?${query}` : endpoint;
        return this.request(url, { method: 'GET' });
    }

    async post(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async put(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    // Моковые данные для демонстрации
    getMockData(endpoint, options = {}) {
        console.log('Используем моковые данные для:', endpoint);
        
        // Имитация задержки сети
        return new Promise(resolve => {
            setTimeout(() => {
                if (endpoint.includes('/menu')) {
                    resolve(this.getMockMenuItems(options));
                } else if (endpoint.includes('/auth')) {
                    resolve(this.getMockAuthData(endpoint, options));
                } else if (endpoint.includes('/employees')) {
                    resolve(this.getMockEmployees());
                } else if (endpoint.includes('/orders')) {
                    resolve(this.getMockOrders());
                } else if (endpoint.includes('/products')) {
                    resolve(this.getMockProducts());
                } else {
                    resolve({ success: false, message: 'Endpoint not mocked' });
                }
            }, 500);
        });
    }

    getMockMenuItems(options = {}) {
        const params = options.body ? JSON.parse(options.body) : {};
        const limit = params.limit || 4;
        
        const mockMenu = [
            {
                id: 1,
                name: 'Филадельфия',
                description: 'Классические роллы с лососем и сливочным сыром',
                price: 350,
                weight: 250,
                calories: 320,
                category: 'rolls',
                image: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3',
                isPopular: true,
                ingredients: ['Лосось', 'Сливочный сыр', 'Огурец', 'Нори', 'Рис']
            },
            {
                id: 2,
                name: 'Калифорния',
                description: 'Роллы с крабом, авокадо и икрой тобико',
                price: 320,
                weight: 230,
                calories: 280,
                category: 'rolls',
                image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?ixlib=rb-4.0.3',
                isPopular: true,
                ingredients: ['Краб', 'Авокадо', 'Икра тобико', 'Огурец']
            },
            {
                id: 3,
                name: 'Нигири с тунцом',
                description: 'Суши с ломтиком свежего тунца',
                price: 150,
                weight: 50,
                calories: 120,
                category: 'sushi',
                image: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3',
                isPopular: true,
                ingredients: ['Тунец', 'Рис', 'Васаби']
            },
            {
                id: 4,
                name: 'Мисо суп',
                description: 'Традиционный японский суп с тофу',
                price: 120,
                weight: 200,
                calories: 90,
                category: 'soups',
                image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?ixlib=rb-4.0.3',
                isPopular: false,
                ingredients: ['Паста мисо', 'Тофу', 'Водоросли']
            }
        ];
        
        return params.popular 
            ? mockMenu.filter(item => item.isPopular).slice(0, limit)
            : mockMenu.slice(0, limit);
    }

    getMockAuthData(endpoint, options) {
        if (endpoint.includes('/login')) {
            const credentials = JSON.parse(options.body || '{}');
            return {
                token: 'mock_jwt_token_' + Date.now(),
                user: {
                    id: 1,
                    name: credentials.email === 'admin@sushibar.ru' ? 'Администратор' : 'Тестовый пользователь',
                    email: credentials.email,
                    role: credentials.email === 'admin@sushibar.ru' ? 'admin' : 'user'
                },
                message: 'Вход выполнен успешно (демо-режим)'
            };
        }
        
        if (endpoint.includes('/register')) {
            const userData = JSON.parse(options.body || '{}');
            return {
                message: 'Регистрация успешна (демо-режим)',
                user: {
                    id: 2,
                    name: userData.name,
                    email: userData.email,
                    role: 'user'
                }
            };
        }
        
        return { success: true, message: 'Моковый ответ' };
    }

    getMockEmployees() {
        return [
            { id: 1, name: 'Иван Петров', email: 'ivan@sushibar.ru', position: 'chef', phone: '+7 (999) 123-45-67', status: 'active', salary: 50000 },
            { id: 2, name: 'Мария Сидорова', email: 'maria@sushibar.ru', position: 'waiter', phone: '+7 (999) 123-45-68', status: 'active', salary: 35000 },
            { id: 3, name: 'Алексей Иванов', email: 'alexey@sushibar.ru', position: 'manager', phone: '+7 (999) 123-45-69', status: 'active', salary: 60000 }
        ];
    }

    getMockOrders() {
        return [
            { id: 1, customerName: 'Иван Петров', total: 380, status: 'completed', createdAt: '2024-01-15T18:30:00Z' },
            { id: 2, customerName: 'Мария Сидорова', total: 350, status: 'delivering', createdAt: '2024-01-15T19:00:00Z' }
        ];
    }

    getMockProducts() {
        return [
            { id: 1, name: 'Лосось', category: 'рыба', quantity: 15.5, unit: 'kg', price: 1200 },
            { id: 2, name: 'Рис для суши', category: 'крупы', quantity: 50, unit: 'kg', price: 150 }
        ];
    }

    // Специфичные методы для приложения
    async login(credentials) {
        return this.post(API_CONFIG.ENDPOINTS.AUTH.LOGIN, credentials);
    }

    async register(userData) {
        return this.post(API_CONFIG.ENDPOINTS.AUTH.REGISTER, userData);
    }

    async getMenuItems(params = {}) {
        return this.get(API_CONFIG.ENDPOINTS.MENU, params);
    }

    async getEmployees() {
        return this.get(API_CONFIG.ENDPOINTS.EMPLOYEES);
    }

    async getOrders(params = {}) {
        return this.get(API_CONFIG.ENDPOINTS.ORDERS, params);
    }

    async getProducts() {
        return this.get(API_CONFIG.ENDPOINTS.PRODUCTS);
    }
}

const API = new ApiClient();

// Утилиты форм
const FormUtils = {
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    validatePassword(password) {
        return password.length >= 6;
    },

    showError(inputId, message) {
        const errorEl = document.getElementById(`${inputId}-error`);
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.style.display = 'block';
        }
    },

    hideError(inputId) {
        const errorEl = document.getElementById(`${inputId}-error`);
        if (errorEl) {
            errorEl.style.display = 'none';
        }
    },

    clearFormErrors(formId) {
        const form = document.getElementById(formId);
        if (form) {
            const errors = form.querySelectorAll('.error-message');
            errors.forEach(error => error.style.display = 'none');
        }
    }
};

// Функция загрузки популярных блюд (с защитой от ошибок)
async function loadPopularDishes() {
    try {
        const container = document.getElementById('popular-dishes');
        if (!container) return;

        // Показываем индикатор загрузки
        container.innerHTML = `
            <div class="loading" style="grid-column: 1/-1; text-align: center; padding: 40px;">
                <i class="fas fa-spinner fa-spin" style="font-size: 2rem; color: var(--primary-color);"></i>
                <p>Загрузка популярных блюд...</p>
            </div>
        `;

        const dishes = await API.getMenuItems({ limit: 4, popular: true });
        
        if (!dishes || !Array.isArray(dishes) || dishes.length === 0) {
            container.innerHTML = `
                <div class="no-data" style="grid-column: 1/-1; text-align: center; padding: 40px;">
                    <i class="fas fa-utensils" style="font-size: 2rem; color: #ccc; margin-bottom: 20px;"></i>
                    <p>Популярные блюда скоро появятся</p>
                </div>
            `;
            return;
        }

        container.innerHTML = dishes.map(dish => `
            <div class="dish-card">
                <div class="dish-image">
                    <img src="${dish.image || 'https://via.placeholder.com/300x200?text=Суши'}" 
                         alt="${dish.name}" 
                         onerror="this.src='https://via.placeholder.com/300x200?text=Суши'">
                </div>
                <div class="dish-info">
                    <h3>${dish.name}</h3>
                    <p>${dish.description?.substring(0, 60) || 'Вкусное японское блюдо'}...</p>
                    <div class="dish-price">
                        <span class="price">${dish.price || 0} ₽</span>
                        <button class="btn btn-primary btn-sm add-to-cart" 
                                data-id="${dish.id}"
                                onclick="addToCart(${dish.id})">
                            <i class="fas fa-cart-plus"></i> В корзину
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Ошибка загрузки блюд:', error);
        const container = document.getElementById('popular-dishes');
        if (container) {
            container.innerHTML = `
                <div class="error-message" style="grid-column: 1/-1; text-align: center; padding: 40px;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 2rem; color: var(--primary-color); margin-bottom: 20px;"></i>
                    <p>Не удалось загрузить популярные блюда</p>
                    <button class="btn btn-outline" onclick="loadPopularDishes()">
                        <i class="fas fa-redo"></i> Попробовать снова
                    </button>
                </div>
            `;
        }
    }
}

// Инициализация переключения видимости пароля
function initPasswordToggles() {
    document.querySelectorAll('.toggle-password').forEach(toggle => {
        toggle.addEventListener('click', function() {
            const input = this.parentElement.querySelector('input');
            const icon = this.querySelector('i');
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });
}

// Функция для добавления в корзину (базовая реализация)
function addToCart(productId, quantity = 1) {
    Notify.success('Товар добавлен в корзину!');
    // Здесь будет логика добавления в корзину
    console.log('Добавлен товар ID:', productId, 'Количество:', quantity);
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', function() {
    console.log('Приложение инициализировано');
    
    // Проверка аутентификации
    Auth.checkAuth();

    // Инициализация меню на мобильных устройствах
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            menuToggle.setAttribute('aria-expanded', 
                menuToggle.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'
            );
        });

        // Закрытие меню при клике на ссылку
        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                menuToggle.setAttribute('aria-expanded', 'false');
            });
        });

        // Закрытие меню при клике вне его области
        document.addEventListener('click', (event) => {
            if (!navMenu.contains(event.target) && !menuToggle.contains(event.target)) {
                navMenu.classList.remove('active');
                menuToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // Загрузка популярных блюд только если контейнер существует
    if (document.getElementById('popular-dishes')) {
        setTimeout(() => {
            loadPopularDishes();
        }, 1000); // Небольшая задержка для лучшего UX
    }

    // Инициализация переключения пароля
    initPasswordToggles();

    // Добавляем обработчик для выхода из системы
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('Вы уверены, что хотите выйти?')) {
                Auth.logout();
            }
        });
    }

    // Добавляем обработчики для добавления в корзину
    document.addEventListener('click', function(e) {
        if (e.target.closest('.add-to-cart')) {
            const button = e.target.closest('.add-to-cart');
            const productId = button.getAttribute('data-id');
            addToCart(productId);
        }
    });

    // Инициализация уведомлений при загрузке
    Notify.success('Добро пожаловать в Суши-бар!', 2000);
});

// Экспорт глобальных объектов
window.Auth = Auth;
window.API = API;
window.Notify = Notify;
window.FormUtils = FormUtils;
window.loadPopularDishes = loadPopularDishes;
window.addToCart = addToCart;