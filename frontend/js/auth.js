// auth.js
document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Страница аутентификации загружена');
    
    // Проверяем, не авторизован ли уже пользователь
    if (checkExistingAuth()) {
        console.log('Пользователь уже авторизован, перенаправляем...');
        redirectToDashboard();
        return;
    }
    
    // Инициализация всех компонентов
    initializeAuthPage();
});

// Проверяет, авторизован ли пользователь
function checkExistingAuth() {
    try {
        const token = localStorage.getItem('auth_token');
        const userStr = localStorage.getItem('user');
        
        if (token && userStr) {
            const user = JSON.parse(userStr);
            window.currentUser = user;
            return true;
        }
    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);
    }
    return false;
}

// Перенаправляет на dashboard
function redirectToDashboard() {
    showNotification(`Добро пожаловать, ${window.currentUser?.name || 'Пользователь'}!`, 'success');
    setTimeout(() => {
        window.location.href = 'dashboard.html';
    }, 1000);
}

function initializeAuthPage() {
    // Инициализация переключения вкладок
    initTabSwitching();
    
    // Инициализация форм
    initLoginForm();
    initRegisterForm();
    
    // Инициализация социальных кнопок
    initSocialButtons();
    
    // Инициализация переключения видимости пароля
    initPasswordToggles();
    
    // Инициализация забыли пароль
    initForgotPassword();
    
    // Проверка наличия уведомления
    checkForNotification();
    
    // Автозаполнение email если есть в localStorage
    autoFillEmail();
}

// ===== ФОРМА ВХОДА =====

function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) {
        console.warn('Форма входа не найдена');
        return;
    }
    
    console.log('✅ Форма входа инициализирована');
    
    // Обработчик отправки формы
    loginForm.addEventListener('submit', handleLoginSubmit);
    
    // Валидация в реальном времени
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    
    if (emailInput) {
        emailInput.addEventListener('blur', () => validateLoginEmail());
        emailInput.addEventListener('input', () => hideError('login-email'));
    }
    
    if (passwordInput) {
        passwordInput.addEventListener('blur', () => validateLoginPassword());
        passwordInput.addEventListener('input', () => hideError('login-password'));
    }
}

async function handleLoginSubmit(event) {
    event.preventDefault();
    console.log('📨 Отправка формы входа');
    
    // Получаем данные формы
    const email = getInputValue('login-email');
    const password = getInputValue('login-password');
    const rememberMe = document.getElementById('remember-me')?.checked || false;
    
    // Валидация
    if (!validateLoginForm(email, password)) {
        return;
    }
    
    try {
        // Блокируем кнопку отправки
        const submitBtn = event.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        setButtonLoading(submitBtn, 'Вход...');
        
        // Подготовка данных для отправки
        const loginData = {
            email: email,
            password: password
        };
        
        console.log('Отправка запроса на сервер:', loginData);
        
        // Отправляем запрос на сервер
        const response = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(loginData)
        });
        
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Ошибка входа');
        }
        
        // Успешный вход
        const user = data.data.user;
        const token = data.data.token;
        
        // Сохраняем данные пользователя
        saveUserData(user, token, rememberMe);
        
        // Показываем уведомление с именем пользователя
        showNotification(`Добро пожаловать, ${user.name}!`, 'success');
        
        // Обновляем глобальное состояние аутентификации
        updateGlobalAuthState(user);
        
        // Перенаправляем на dashboard
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
        
    } catch (error) {
        console.error('❌ Ошибка входа:', error);
        showNotification(error.message || 'Ошибка входа. Проверьте email и пароль.', 'error');
        
        // Восстанавливаем кнопку
        const submitBtn = event.target.querySelector('button[type="submit"]');
        resetButton(submitBtn, originalText);
    }
}

// ===== ФОРМА РЕГИСТРАЦИИ =====

function initRegisterForm() {
    const registerForm = document.getElementById('registerForm');
    if (!registerForm) {
        console.warn('Форма регистрации не найдена');
        return;
    }
    
    console.log('✅ Форма регистрации инициализирована');
    
    // Обработчик отправки формы
    registerForm.addEventListener('submit', handleRegisterSubmit);
    
    // Валидация в реальном времени
    const inputs = ['register-name', 'register-email', 'register-password', 'register-confirm-password'];
    
    inputs.forEach(inputId => {
        const input = document.getElementById(inputId);
        if (input) {
            input.addEventListener('blur', () => validateRegisterField(inputId));
            input.addEventListener('input', () => {
                hideError(inputId);
                if (inputId === 'register-password') {
                    updatePasswordStrength(input.value);
                }
            });
        }
    });
    
    // Обработчик для чекбокса условий
    const termsCheckbox = document.getElementById('terms');
    if (termsCheckbox) {
        termsCheckbox.addEventListener('change', () => validateTerms());
    }
}

async function handleRegisterSubmit(event) {
    event.preventDefault();
    console.log('📨 Отправка формы регистрации');
    
    // Получаем данные формы
    const name = getInputValue('register-name');
    const email = getInputValue('register-email');
    const password = getInputValue('register-password');
    const confirmPassword = getInputValue('register-confirm-password');
    const termsAccepted = document.getElementById('terms')?.checked || false;
    
    // Валидация
    if (!validateRegisterForm(name, email, password, confirmPassword, termsAccepted)) {
        return;
    }
    
    try {
        // Блокируем кнопку отправки
        const submitBtn = event.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        setButtonLoading(submitBtn, 'Регистрация...');
        
        // Подготовка данных для отправки
        const registerData = {
            name: name,
            email: email,
            password: password,
            role: 'user' // По умолчанию обычный пользователь
        };
        
        console.log('Отправка запроса на сервер:', registerData);
        
        // Отправляем запрос на сервер
        const response = await fetch('http://localhost:3000/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(registerData)
        });
        
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Ошибка регистрации');
        }
        
        // Успешная регистрация
        const user = data.data.user;
        const token = data.data.token;
        
        // Сохраняем данные пользователя
        saveUserData(user, token, true);
        
        // Показываем уведомление с именем пользователя
        showNotification(`Регистрация успешна! Добро пожаловать, ${user.name}!`, 'success');
        
        // Обновляем глобальное состояние аутентификации
        updateGlobalAuthState(user);
        
        // Перенаправляем на dashboard
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
        
    } catch (error) {
        console.error('❌ Ошибка регистрации:', error);
        showNotification(error.message || 'Ошибка регистрации. Попробуйте позже.', 'error');
        
        // Восстанавливаем кнопку
        const submitBtn = event.target.querySelector('button[type="submit"]');
        resetButton(submitBtn, originalText);
    }
}

// ===== ФУНКЦИИ ДЛЯ РАБОТЫ С ДАННЫМИ ПОЛЬЗОВАТЕЛЯ =====

function saveUserData(user, token, rememberMe) {
    try {
        // Сохраняем токен и пользователя
        localStorage.setItem('auth_token', JSON.stringify(token));
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('last_auth_time', new Date().toISOString());
        
        if (rememberMe) {
            localStorage.setItem('remember_me', 'true');
            localStorage.setItem('saved_email', user.email);
        } else {
            localStorage.removeItem('remember_me');
        }
        
        console.log('✅ Данные пользователя сохранены:', user);
        return true;
    } catch (error) {
        console.error('❌ Ошибка сохранения данных:', error);
        return false;
    }
}

function updateGlobalAuthState(user) {
    // Обновляем глобальную переменную
    window.currentUser = user;
    
    // Отправляем кастомное событие для обновления всех страниц
    const authEvent = new CustomEvent('authStateChanged', { 
        detail: { user: user, isAuthenticated: true } 
    });
    window.dispatchEvent(authEvent);
    
    console.log('🔄 Состояние авторизации обновлено:', user);
}

// ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====

function getInputValue(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : '';
}

function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function showError(fieldId, message) {
    const errorEl = document.getElementById(`${fieldId}-error`);
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.style.display = 'block';
        errorEl.classList.add('show');
        
        // Добавляем класс ошибки к полю ввода
        const input = document.getElementById(fieldId);
        if (input) {
            input.classList.add('error');
        }
    }
}

function hideError(fieldId) {
    const errorEl = document.getElementById(`${fieldId}-error`);
    if (errorEl) {
        errorEl.style.display = 'none';
        errorEl.classList.remove('show');
        
        // Убираем класс ошибки с поля ввода
        const input = document.getElementById(fieldId);
        if (input) {
            input.classList.remove('error');
        }
    }
}

function clearAllErrors() {
    document.querySelectorAll('.error-message').forEach(el => {
        el.style.display = 'none';
        el.classList.remove('show');
    });
    
    document.querySelectorAll('input.error').forEach(input => {
        input.classList.remove('error');
    });
}

function setButtonLoading(button, text) {
    if (button) {
        button.dataset.originalText = button.innerHTML;
        button.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${text}`;
        button.disabled = true;
    }
}

function resetButton(button, originalText) {
    if (button) {
        button.innerHTML = originalText || button.dataset.originalText || '';
        button.disabled = false;
    }
}

function showNotification(message, type = 'info') {
    // Используем существующий элемент уведомления или создаем новый
    let notification = document.getElementById('notification');
    
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'notification';
        document.body.appendChild(notification);
    }
    
    // Настраиваем стили
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'error' ? '#e63946' : type === 'success' ? '#2a9d8f' : '#457b9d'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
        max-width: 400px;
    `;
    
    notification.style.display = 'block';
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            notification.style.display = 'none';
        }, 300);
    }, 3000);
}

// Добавляем CSS для анимаций
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    input.error {
        border-color: #e63946 !important;
        background-color: rgba(230, 57, 70, 0.05) !important;
    }
    
    .error-message.show {
        display: block !important;
        animation: shake 0.5s ease;
    }
    
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);