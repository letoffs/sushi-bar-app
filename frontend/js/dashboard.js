// dashboard.js
// Логика панели управления

// Конфигурация API
const API_CONFIG = {
    BASE_URL: 'http://localhost:3000/api',
    ENDPOINTS: {
        EMPLOYEES: '/employees',
        MENU: '/menu',
        ORDERS: '/orders',
        PRODUCTS: '/products',
        AUTH: '/auth',
        CHEFS: '/chefs'
    }
};

// Утилиты для работы с API
const API = {
    async get(endpoint) {
        const token = localStorage.getItem('auth_token');
        const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return response.json();
    },
    
    async post(endpoint, data) {
        const token = localStorage.getItem('auth_token');
        const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return response.json();
    },
    
    async put(endpoint, data) {
        const token = localStorage.getItem('auth_token');
        const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return response.json();
    },
    
    async delete(endpoint) {
        const token = localStorage.getItem('auth_token');
        const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return response.json();
    }
};

// Утилиты для форм
const FormUtils = {
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },
    
    validatePhone(phone) {
        const re = /^[\+]?[7-8]?[0-9\s\-\(\)]{10,}$/;
        return re.test(phone);
    }
};

// Система уведомлений
const Notify = {
    show(message, type = 'info') {
        // Создаем или находим контейнер для уведомлений
        let notification = document.getElementById('notification');
        
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'notification';
            document.body.appendChild(notification);
        }
        
        // Очищаем предыдущие уведомления
        notification.innerHTML = '';
        
        // Создаем элемент уведомления
        const notificationEl = document.createElement('div');
        notificationEl.className = `notification ${type}`;
        notificationEl.textContent = message;
        
        // Добавляем стили
        notificationEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            animation: slideIn 0.3s ease;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        
        // Цвета в зависимости от типа
        switch (type) {
            case 'success':
                notificationEl.style.background = '#2a9d8f';
                break;
            case 'error':
                notificationEl.style.background = '#e63946';
                break;
            case 'warning':
                notificationEl.style.background = '#f4a261';
                break;
            default:
                notificationEl.style.background = '#457b9d';
        }
        
        notification.appendChild(notificationEl);
        
        // Автоматическое скрытие через 3 секунды
        setTimeout(() => {
            notificationEl.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notificationEl.parentNode) {
                    notificationEl.parentNode.removeChild(notificationEl);
                }
            }, 300);
        }, 3000);
    },
    
    success(message) {
        this.show(message, 'success');
    },
    
    error(message) {
        this.show(message, 'error');
    },
    
    info(message) {
        this.show(message, 'info');
    },
    
    warning(message) {
        this.show(message, 'warning');
    }
};

// Добавляем CSS анимации для уведомлений
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(notificationStyles);

// Управление авторизацией
const Auth = {
    isAuthenticated() {
        const token = localStorage.getItem('auth_token');
        const user = localStorage.getItem('user');
        return !!(token && user);
    },
    
    getUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    },
    
    logout() {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        Notify.success('Вы успешно вышли из системы');
        setTimeout(() => {
            window.location.href = 'auth.html';
        }, 1500);
    },
    
    checkAuth() {
        if (!this.isAuthenticated()) {
            Notify.error('Требуется авторизация');
            setTimeout(() => {
                window.location.href = 'auth.html';
            }, 1500);
            return false;
        }
        
        const user = this.getUser();
        if (user.role !== 'admin') {
            Notify.error('Доступ запрещен. Требуются права администратора.');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
            return false;
        }
        
        return true;
    }
};

// Переменные для состояния
let currentSection = 'employees';
let currentData = [];
let currentEditId = null;

document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Панель управления загружена');
    
    // Проверка авторизации
    if (!Auth.checkAuth()) {
        return;
    }
    
    // Загружаем пользователя и обновляем интерфейс
    const user = Auth.getUser();
    updateUserInfo(user);
    
    // Инициализация навигации в сайдбаре
    initSidebarNavigation();
    
    // Инициализация кнопки выхода
    initLogoutButton();
    
    // Инициализация модального окна
    initModal();
    
    // Инициализация формы
    initForm();
    
    // Загрузка статистики
    loadDashboardStats();
    
    // Загрузка начальных данных
    loadSectionData('employees');
});

// Обновление информации о пользователе в интерфейсе
function updateUserInfo(user) {
    const userNameEl = document.getElementById('user-name');
    if (userNameEl && user) {
        userNameEl.textContent = user.name || 'Администратор';
    }
    
    // Также можно обновить другие элементы с информацией о пользователе
    const userRoleEl = document.querySelector('.user-role');
    if (userRoleEl && user) {
        userRoleEl.textContent = user.role === 'admin' ? 'Администратор' : 'Пользователь';
    }
}

// Рендеринг таблицы данных
function renderDataTable(section, data) {
    const tableBody = document.getElementById('table-body');
    if (!tableBody) return;
    
    // Проверяем структуру данных
    console.log('📊 Данные для рендеринга:', data);
    
    if (!data || (Array.isArray(data) && data.length === 0)) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    <i class="fas fa-inbox" style="font-size: 3rem; color: #6c757d; margin-bottom: 20px;"></i>
                    <h3 style="color: #6c757d; margin-bottom: 10px;">Нет данных</h3>
                    <p style="color: #6c757d;">Добавьте первую запись, нажав кнопку "Добавить нового"</p>
                </td>
            </tr>
        `;
        return;
    }
    
    // Преобразуем данные в массив, если это объект
    let dataArray = data;
    if (data.data && Array.isArray(data.data)) {
        dataArray = data.data;
    } else if (!Array.isArray(data)) {
        dataArray = [data];
    }
    
    // Генерируем строки таблицы
    let rowsHTML = '';
    
    if (section === 'employees') {
        rowsHTML = dataArray.map(item => `
            <tr>
                <td>${item.id || '-'}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="width: 40px; height: 40px; background: #f8f9fa; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                            <i class="fas fa-user" style="color: #6c757d;"></i>
                        </div>
                        <div>
                            <strong style="display: block;">${item.fullName || item.name || 'Не указано'}</strong>
                            <small style="color: #6c757d;">${item.email || 'Нет email'}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="status-badge ${item.isActive !== false ? 'status-active' : 'status-inactive'}">
                        ${item.isActive !== false ? 'Активен' : 'Неактивен'}
                    </span>
                </td>
                <td>${item.specialization || item.position || 'Не указана'}</td>
                <td>${item.salary ? `${item.salary.toLocaleString()} ₽` : 'Не указана'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-action btn-edit" onclick="editItem(${item.id})" title="Редактировать">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-action btn-delete" onclick="deleteItem(${item.id})" title="Удалить">
                            <i class="fas fa-trash"></i>
                        </button>
                        <button class="btn-action btn-view" onclick="viewItem(${item.id})" title="Просмотр">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    } else {
        // Для других секций можно добавить свой рендеринг
        rowsHTML = dataArray.map(item => `
            <tr>
                <td>${item.id || '-'}</td>
                <td>${item.name || item.title || 'Без названия'}</td>
                <td>${item.description ? item.description.substring(0, 50) + '...' : '-'}</td>
                <td>
                    <span class="status-badge ${item.status === 'active' ? 'status-active' : 'status-inactive'}">
                        ${item.status === 'active' ? 'Активно' : 'Неактивно'}
                    </span>
                </td>
                <td>${item.price || item.quantity || item.total || '0'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-action btn-edit" onclick="editItem(${item.id})" title="Редактировать">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-action btn-delete" onclick="deleteItem(${item.id})" title="Удалить">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }
    
    tableBody.innerHTML = rowsHTML;
}

// Инициализация навигации в сайдбаре
function initSidebarNavigation() {
    const navLinks = document.querySelectorAll('.sidebar-nav a[data-section]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Обновляем активную ссылку
            document.querySelectorAll('.sidebar-nav a').forEach(a => {
                a.classList.remove('active');
            });
            this.classList.add('active');
            
            // Загружаем данные для выбранной секции
            const section = this.dataset.section;
            currentSection = section;
            loadSectionData(section);
        });
    });
}

// Инициализация кнопки выхода
function initLogoutButton() {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (confirm('Вы уверены, что хотите выйти?')) {
                Auth.logout();
            }
        });
    }
}

// Инициализация модального окна
function initModal() {
    const modal = document.getElementById('crud-modal');
    const modalClose = document.getElementById('modal-close');
    const cancelBtn = document.getElementById('cancel-btn');
    
    // Закрытие модального окна
    [modalClose, cancelBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', () => {
                closeModal();
            });
        }
    });
    
    // Закрытие по клику вне модального окна
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // Кнопка "Добавить нового"
    const addBtn = document.getElementById('add-new-btn');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            openModal('add');
        });
    }
}

// Инициализация формы
function initForm() {
    const crudForm = document.getElementById('crud-form');
    if (crudForm) {
        crudForm.addEventListener('submit', handleFormSubmit);
    }
}

// Открытие модального окна для добавления/редактирования
function openModal(action = 'add', data = null) {
    const modal = document.getElementById('crud-modal');
    const modalTitle = document.getElementById('modal-title');
    const formFields = document.getElementById('form-fields');
    const submitBtn = document.getElementById('submit-btn');
    
    if (!modal || !modalTitle || !formFields || !submitBtn) return;
    
    // Устанавливаем заголовок
    const titles = {
        employees: 'сотрудника',
        menu: 'позиции меню',
        orders: 'заказа',
        products: 'продукта'
    };
    
    modalTitle.textContent = action === 'add' 
        ? `Добавить ${titles[currentSection] || 'запись'}` 
        : `Редактировать ${titles[currentSection] || 'запись'}`;
    
    submitBtn.textContent = action === 'add' ? 'Создать' : 'Сохранить';
    
    // Генерируем поля формы
    const fields = getFormFieldsForSection(currentSection, data);
    formFields.innerHTML = fields;
    
    // Сохраняем ID для редактирования
    currentEditId = data ? data.id : null;
    
    // Показываем модальное окно
    modal.classList.add('active');
}

// Закрытие модального окна
function closeModal() {
    const modal = document.getElementById('crud-modal');
    if (modal) {
        modal.classList.remove('active');
        const form = document.getElementById('crud-form');
        if (form) form.reset();
        currentEditId = null;
    }
}

// Получение полей формы для секции
function getFormFieldsForSection(section, data = null) {
    if (section === 'employees') {
        return `
            <div class="form-group">
                <label for="employee-name">Полное имя *</label>
                <input type="text" id="employee-name" name="fullName" 
                       value="${data?.fullName || ''}" required 
                       placeholder="Иванов Иван Иванович">
            </div>
            <div class="form-group">
                <label for="employee-email">Email *</label>
                <input type="email" id="employee-email" name="email" 
                       value="${data?.email || ''}" required 
                       placeholder="ivanov@example.com">
            </div>
            <div class="form-group">
                <label for="employee-position">Специализация *</label>
                <select id="employee-position" name="specialization" required>
                    <option value="">Выберите специализацию</option>
                    <option value="суши-мастер" ${data?.specialization === 'суши-мастер' ? 'selected' : ''}>Суши-мастер</option>
                    <option value="запеченные роллы" ${data?.specialization === 'запеченные роллы' ? 'selected' : ''}>Запеченные роллы</option>
                    <option value="повар холодных закусок" ${data?.specialization === 'повар холодных закусок' ? 'selected' : ''}>Повар холодных закусок</option>
                    <option value="менеджер зала" ${data?.specialization === 'менеджер зала' ? 'selected' : ''}>Менеджер зала</option>
                    <option value="официант" ${data?.specialization === 'официант' ? 'selected' : ''}>Официант</option>
                    <option value="курьер" ${data?.specialization === 'курьер' ? 'selected' : ''}>Курьер</option>
                </select>
            </div>
            <div class="form-group">
                <label for="employee-phone">Телефон *</label>
                <input type="tel" id="employee-phone" name="phone" 
                       value="${data?.phone || ''}" required 
                       placeholder="+7 (999) 123-45-67">
            </div>
            <div class="form-group">
                <label for="employee-salary">Зарплата (₽) *</label>
                <input type="number" id="employee-salary" name="salary" 
                       value="${data?.salary || ''}" required 
                       placeholder="50000" min="0" step="1000">
            </div>
            <div class="form-group">
                <label for="employee-rating">Рейтинг (1-5)</label>
                <input type="number" id="employee-rating" name="rating" 
                       value="${data?.rating || '0'}" min="0" max="5" step="0.1">
            </div>
            <div class="form-group">
                <label for="employee-hireDate">Дата приема *</label>
                <input type="date" id="employee-hireDate" name="hireDate" 
                       value="${data?.hireDate || new Date().toISOString().split('T')[0]}" required>
            </div>
            <div class="form-group">
                <label for="employee-description">Описание</label>
                <textarea id="employee-description" name="description" rows="3"
                          placeholder="Опыт работы, навыки, особенности">${data?.description || ''}</textarea>
            </div>
            <div class="form-group">
                <label class="checkbox-label">
                    <input type="checkbox" id="employee-isActive" name="isActive" 
                           ${(data?.isActive !== false) ? 'checked' : ''}>
                    <span>Активный сотрудник</span>
                </label>
            </div>
        `;
    }
    
    // Для других секций можно добавить свои формы
    return `<p>Форма для раздела "${section}" в разработке</p>`;
}

// Обработка отправки формы
async function handleFormSubmit(event) {
    event.preventDefault();
    
    console.log('📨 Отправка формы...');
    
    const form = event.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Преобразуем типы данных
    data.salary = parseFloat(data.salary) || 0;
    data.rating = parseFloat(data.rating) || 0;
    data.isActive = data.isActive === 'on';
    
    try {
        const submitBtn = document.getElementById('submit-btn');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Сохранение...';
        submitBtn.disabled = true;
        
        let response;
        let endpoint;
        
        // Определяем endpoint в зависимости от текущей секции
        switch (currentSection) {
            case 'employees':
                endpoint = currentEditId 
                    ? `${API_CONFIG.ENDPOINTS.CHEFS}/${currentEditId}`
                    : API_CONFIG.ENDPOINTS.CHEFS;
                break;
            default:
                endpoint = currentEditId
                    ? `${API_CONFIG.ENDPOINTS[currentSection.toUpperCase()]}/${currentEditId}`
                    : API_CONFIG.ENDPOINTS[currentSection.toUpperCase()];
        }
        
        if (currentEditId) {
            // Редактирование существующей записи
            console.log('Редактирование:', endpoint, data);
            response = await API.put(endpoint, data);
            Notify.success('Сотрудник успешно обновлен!');
        } else {
            // Добавление нового сотрудника
            console.log('Добавление:', endpoint, data);
            response = await API.post(endpoint, data);
            Notify.success('Новый сотрудник успешно добавлен!');
        }
        
        // Закрываем модальное окно
        closeModal();
        
        // Обновляем таблицу
        loadSectionData(currentSection);
        loadDashboardStats();
        
        // Восстанавливаем кнопку
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        
    } catch (error) {
        console.error('Ошибка сохранения:', error);
        Notify.error(error.message || 'Ошибка при сохранении данных');
        
        const submitBtn = document.getElementById('submit-btn');
        submitBtn.textContent = 'Сохранить';
        submitBtn.disabled = false;
    }
}

// Загрузка статистики дашборда
async function loadDashboardStats() {
    try {
        // Загружаем данные с сервера
        const [chefsResponse, menuResponse, ordersResponse] = await Promise.all([
            API.get(API_CONFIG.ENDPOINTS.CHEFS),
            API.get(API_CONFIG.ENDPOINTS.MENU),
            API.get(API_CONFIG.ENDPOINTS.ORDERS)
        ]);
        
        // Фильтруем заказы за сегодня
        const today = new Date().toISOString().split('T')[0];
        const todayOrders = ordersResponse.data.filter(order => 
            order.createdAt && order.createdAt.startsWith(today)
        ).length;
        
        // Выручка за сегодня
        const todayRevenue = ordersResponse.data
            .filter(order => order.createdAt && order.createdAt.startsWith(today))
            .reduce((sum, order) => sum + (order.finalAmount || order.totalAmount || 0), 0);
        
        // Обновляем статистику
        document.getElementById('total-orders').textContent = todayOrders;
        document.getElementById('total-revenue').textContent = `${todayRevenue.toLocaleString()} ₽`;
        document.getElementById('total-employees').textContent = chefsResponse.data?.length || 0;
        document.getElementById('total-menu-items').textContent = menuResponse.data?.items?.length || 0;
        
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
        // Не показываем ошибку пользователю, чтобы не мешать работе
    }
}

// Загрузка данных для секции
// Загрузка данных для секции
async function loadSectionData(section) {
    try {
        console.log(`🔄 Загрузка данных для секции: ${section}`);
        
        // Обновляем заголовок секции
        const sectionTitle = document.getElementById('section-title');
        if (sectionTitle) {
            const titles = {
                employees: 'Управление сотрудниками',
                menu: 'Управление меню',
                orders: 'Управление заказами',
                products: 'Управление продуктами'
            };
            sectionTitle.textContent = titles[section] || 'Управление данными';
        }
        
        let endpoint;
        
        switch (section) {
            case 'employees':
                endpoint = API_CONFIG.ENDPOINTS.CHEFS;
                break;
            case 'menu':
                endpoint = API_CONFIG.ENDPOINTS.MENU;
                break;
            case 'orders':
                endpoint = API_CONFIG.ENDPOINTS.ORDERS;
                break;
            case 'products':
                endpoint = API_CONFIG.ENDPOINTS.PRODUCTS;
                break;
            default:
                console.error(`❌ Неизвестная секция: ${section}`);
                return;
        }
        
        console.log(`📡 Запрос к API: ${API_CONFIG.BASE_URL}${endpoint}`);
        
        const response = await API.get(endpoint);
        console.log('📦 Ответ от API:', response);
        
        // Сохраняем данные
        currentData = response;
        
        // Рендерим таблицу
        renderDataTable(section, currentData);
        
        console.log(`✅ Данные для секции "${section}" загружены`);
        
    } catch (error) {
        console.error(`❌ Ошибка загрузки данных для секции ${section}:`, error);
        Notify.error('Не удалось загрузить данные: ' + error.message);
        
        // Показываем сообщение об ошибке в таблице
        const tableBody = document.getElementById('table-body');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #f4a261; margin-bottom: 20px;"></i>
                        <h3 style="color: #6c757d; margin-bottom: 10px;">Ошибка загрузки данных</h3>
                        <p style="color: #6c757d;">${error.message}</p>
                        <button onclick="loadSectionData('${section}')" class="btn btn-primary" style="margin-top: 20px;">
                            <i class="fas fa-redo"></i> Повторить попытку
                        </button>
                    </td>
                </tr>
            `;
        }
    }
}

// Рендеринг таблицы данных
function renderDataTable(section, data) {
    const tableBody = document.getElementById('table-body');
    if (!tableBody) return;
    
    if (!data || data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    <i class="fas fa-inbox" style="font-size: 3rem; color: #6c757d; margin-bottom: 20px;"></i>
                    <h3 style="color: #6c757d; margin-bottom: 10px;">Нет данных</h3>
                    <p style="color: #6c757d;">Добавьте первую запись, нажав кнопку "Добавить нового"</p>
                </td>
            </tr>
        `;
        return;
    }
    
    // Генерируем строки таблицы
    let rowsHTML = '';
    
    if (section === 'employees') {
        rowsHTML = data.map(item => `
            <tr>
                <td>${item.id || '-'}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="width: 40px; height: 40px; background: #f8f9fa; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                            <i class="fas fa-user" style="color: #6c757d;"></i>
                        </div>
                        <div>
                            <strong style="display: block;">${item.fullName || item.name || 'Не указано'}</strong>
                            <small style="color: #6c757d;">${item.email || 'Нет email'}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="status-badge ${item.isActive !== false ? 'status-active' : 'status-inactive'}">
                        ${item.isActive !== false ? 'Активен' : 'Неактивен'}
                    </span>
                </td>
                <td>${item.specialization || item.position || 'Не указана'}</td>
                <td>${item.salary ? `${item.salary.toLocaleString()} ₽` : 'Не указана'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-action btn-edit" onclick="editItem(${item.id})" title="Редактировать">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-action btn-delete" onclick="deleteItem(${item.id})" title="Удалить">
                            <i class="fas fa-trash"></i>
                        </button>
                        <button class="btn-action btn-view" onclick="viewItem(${item.id})" title="Просмотр">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    } else {
        // Для других секций можно добавить свой рендеринг
        rowsHTML = data.map(item => `
            <tr>
                <td>${item.id || '-'}</td>
                <td>${item.name || item.title || 'Без названия'}</td>
                <td>${item.description ? item.description.substring(0, 50) + '...' : '-'}</td>
                <td>
                    <span class="status-badge ${item.status === 'active' ? 'status-active' : 'status-inactive'}">
                        ${item.status === 'active' ? 'Активно' : 'Неактивно'}
                    </span>
                </td>
                <td>${item.price || item.quantity || item.total || '0'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-action btn-edit" onclick="editItem(${item.id})" title="Редактировать">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-action btn-delete" onclick="deleteItem(${item.id})" title="Удалить">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }
    
    tableBody.innerHTML = rowsHTML;
}

// Функции для работы с записями (глобальные для использования в onclick)
window.editItem = async function(id) {
    try {
        // Определяем endpoint в зависимости от текущей секции
        let endpoint;
        switch (currentSection) {
            case 'employees':
                endpoint = API_CONFIG.ENDPOINTS.CHEFS;
                break;
            case 'menu':
                endpoint = API_CONFIG.ENDPOINTS.MENU;
                break;
            default:
                endpoint = `/${currentSection}/${id}`;
        }
        
        const response = await API.get(`${endpoint}/${id}`);
        
        if (response.data || response) {
            openModal('edit', response.data || response);
        }
        
    } catch (error) {
        console.error('Ошибка загрузки данных для редактирования:', error);
        Notify.error('Не удалось загрузить данные для редактирования');
    }
};

window.deleteItem = async function(id) {
    if (!confirm('Вы уверены, что хотите удалить эту запись? Это действие нельзя отменить.')) {
        return;
    }
    
    try {
        // Определяем endpoint в зависимости от текущей секции
        let endpoint;
        switch (currentSection) {
            case 'employees':
                endpoint = API_CONFIG.ENDPOINTS.CHEFS;
                break;
            case 'menu':
                endpoint = API_CONFIG.ENDPOINTS.MENU;
                break;
            default:
                endpoint = `/${currentSection}/${id}`;
        }
        
        await API.delete(`${endpoint}/${id}`);
        
        Notify.success('Запись успешно удалена');
        
        // Обновляем данные
        loadSectionData(currentSection);
        loadDashboardStats();
        
    } catch (error) {
        console.error('Ошибка удаления:', error);
        Notify.error(error.message || 'Ошибка при удалении записи');
    }
};

window.viewItem = function(id) {
    Notify.info(`Просмотр записи #${id}`, 'info');
    // Здесь можно реализовать детальный просмотр записи
    // Например, открыть модальное окно с подробной информацией
};

// Инициализация поиска
function initSearch() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(function() {
            filterTable(this.value);
        }, 300));
    }
}

// Фильтрация таблицы
function filterTable(query) {
    const tableBody = document.getElementById('table-body');
    if (!tableBody) return;
    
    const rows = tableBody.querySelectorAll('tr');
    let hasResults = false;
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        if (text.includes(query.toLowerCase())) {
            row.style.display = '';
            hasResults = true;
        } else {
            row.style.display = 'none';
        }
    });
    
    // Показываем сообщение, если ничего не найдено
    if (!hasResults && query) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    <i class="fas fa-search" style="font-size: 3rem; color: #6c757d; margin-bottom: 20px;"></i>
                    <h3 style="color: #6c757d; margin-bottom: 10px;">Ничего не найдено</h3>
                    <p style="color: #6c757d;">По запросу "${query}" ничего не найдено</p>
                </td>
            </tr>
        `;
    }
}

// Дебаунс для поиска
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Инициализация после загрузки DOM
setTimeout(() => {
    initSearch();
}, 100);