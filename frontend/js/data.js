// Логика страницы данных (меню суши-бара)

document.addEventListener('DOMContentLoaded', function() {
    // Проверка аутентификации
    Auth.checkAuth();
    
    // Инициализация фильтров и поиска
    initFilters();
    
    // Инициализация корзины
    initCart();
    
    // Инициализация переключения вида
    initViewToggle();
    
    // Загрузка данных меню
    loadMenuData();
    
    // Инициализация модального окна
    initDishModal();
    
    // Инициализация пагинации
    initPagination();
    
    // Инициализация CRUD операций
    if (typeof dishCRUD !== 'undefined') {
        dishCRUD.init();
    }
});

// Инициализация фильтров
function initFilters() {
    const searchInput = document.getElementById('menu-search');
    const categoryFilter = document.getElementById('category-filter');
    const sortSelect = document.getElementById('sort-by');
    const resetBtn = document.getElementById('reset-filters');
    
    if (searchInput) {
        searchInput.addEventListener('input', debounce(function() {
            filterDishes();
        }, 300));
    }
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterDishes);
    }
    
    if (sortSelect) {
        sortSelect.addEventListener('change', filterDishes);
    }
    
    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            searchInput.value = '';
            categoryFilter.value = 'all';
            sortSelect.value = 'name';
            filterDishes();
            Notify.info('Фильтры сброшены');
        });
    }
}

// Инициализация корзины
function initCart() {
    // Загрузка корзины из localStorage
    loadCartFromStorage();
    
    // Обновление отображения корзины
    updateCartDisplay();
    
    // Обработчик кнопки оформления заказа
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', handleCheckout);
    }
}

// Инициализация переключения вида
function initViewToggle() {
    const viewBtns = document.querySelectorAll('.view-btn');
    const gridView = document.getElementById('dishes-grid-view');
    const listView = document.getElementById('dishes-list-view');
    
    viewBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const view = this.dataset.view;
            
            // Обновляем активную кнопку
            viewBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // Переключаем вид
            if (view === 'grid') {
                gridView.style.display = 'grid';
                listView.style.display = 'none';
            } else {
                gridView.style.display = 'none';
                listView.style.display = 'block';
            }
        });
    });
}

// Загрузка данных меню
async function loadMenuData() {
    try {
        // Показываем индикатор загрузки
        showLoadingIndicator();
        
        // Сначала пробуем загрузить из localStorage (для демонстрации)
        let dishes = [];
        const localDishes = Storage.get('sushi_menu');
        
        if (localDishes && Array.isArray(localDishes) && localDishes.length > 0) {
            dishes = localDishes;
            console.log('Загружены локальные данные:', dishes.length, 'блюд');
        } else {
            // Пробуем загрузить с сервера
            try {
                dishes = await API.getMenuItems();
                console.log('Загружены данные с сервера:', dishes?.length || 0, 'блюд');
            } catch (serverError) {
                console.log('Сервер недоступен, используем демо-данные');
                dishes = getMockMenuData();
                
                // Сохраняем демо-данные в localStorage
                Storage.set('sushi_menu', dishes);
            }
        }
        
        // Сохраняем данные для фильтрации
        window.menuData = dishes || [];
        
        // Если данных нет, загружаем моки
        if (window.menuData.length === 0) {
            console.log('Нет данных, загружаем демо-меню');
            window.menuData = getMockMenuData();
            Storage.set('sushi_menu', window.menuData);
        }
        
        // Отображаем блюда
        displayDishes(window.menuData);
        
        // Обновляем пагинацию
        updatePagination();
        
    } catch (error) {
        console.error('Ошибка загрузки меню:', error);
        Notify.error('Не удалось загрузить меню');
        
        // Показываем моки для демонстрации
        loadMockMenuData();
    }
}

// Показать индикатор загрузки
function showLoadingIndicator() {
    const gridView = document.getElementById('dishes-grid-view');
    const listView = document.getElementById('dishes-table-body');
    
    const loadingHTML = `
        <div class="loading-indicator" style="grid-column: 1/-1; text-align: center; padding: 40px;">
            <i class="fas fa-spinner fa-spin" style="font-size: 3rem; color: var(--primary-color);"></i>
            <p>Загрузка меню...</p>
        </div>
    `;
    
    if (gridView) gridView.innerHTML = loadingHTML;
    if (listView) listView.innerHTML = `<tr><td colspan="7">${loadingHTML}</td></tr>`;
}

// Получение демо-данных
function getMockMenuData() {
    return [
        {
            id: 1,
            name: 'Филадельфия',
            description: 'Классические роллы с лососем, сливочным сыром и огурцом',
            category: 'rolls',
            price: 350,
            weight: 250,
            calories: 320,
            ingredients: ['Лосось', 'Сливочный сыр', 'Огурец', 'Нори', 'Рис'],
            image: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 95,
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 2,
            name: 'Калифорния',
            description: 'Роллы с крабом, авокадо и икрой тобико',
            category: 'rolls',
            price: 320,
            weight: 230,
            calories: 280,
            ingredients: ['Краб', 'Авокадо', 'Икра тобико', 'Огурец', 'Майонез', 'Нори', 'Рис'],
            image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 85,
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 3,
            name: 'Нигири с тунцом',
            description: 'Суши с ломтиком свежего тунца на рисовой подушке',
            category: 'sushi',
            price: 150,
            weight: 50,
            calories: 80,
            ingredients: ['Тунец', 'Рис', 'Васаби', 'Соевый соус'],
            image: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 75,
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 4,
            name: 'Мисо суп',
            description: 'Традиционный японский суп с тофу и водорослями',
            category: 'soups',
            price: 120,
            weight: 200,
            calories: 90,
            ingredients: ['Паста мисо', 'Тофу', 'Водоросли вакаме', 'Зеленый лук'],
            image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 70,
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 5,
            name: 'Сашими из лосося',
            description: 'Тонко нарезанный свежий лосось',
            category: 'sashimi',
            price: 280,
            weight: 100,
            calories: 180,
            ingredients: ['Лосось', 'Васаби', 'Соевый соус'],
            image: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 65,
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 6,
            name: 'Темпура',
            description: 'Креветки в хрустящем кляре',
            category: 'hot',
            price: 290,
            weight: 180,
            calories: 250,
            ingredients: ['Креветки', 'Мука', 'Яйцо', 'Масло для жарки'],
            image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 60,
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 7,
            name: 'Чай зеленый',
            description: 'Натуральный зеленый чай',
            category: 'drinks',
            price: 80,
            weight: 250,
            calories: 5,
            ingredients: ['Зеленый чай', 'Вода'],
            image: 'https://images.unsplash.com/photo-1561047029-3000c68339ca?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 90,
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 8,
            name: 'Якитори',
            description: 'Куриные шашлычки в соусе терияки',
            category: 'hot',
            price: 220,
            weight: 150,
            calories: 210,
            ingredients: ['Курица', 'Соус терияки', 'Лук', 'Кунжут'],
            image: 'https://images.unsplash.com/photo-1553621042-f6e147245754?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
            popularity: 55,
            createdAt: '2024-01-15T10:30:00Z'
        }
    ];
}

// Загрузка моковых данных для демонстрации
function loadMockMenuData() {
    const mockDishes = getMockMenuData();
    window.menuData = mockDishes;
    displayDishes(mockDishes);
    updatePagination();
}

// Отображение блюд
function displayDishes(dishes) {
    const gridView = document.getElementById('dishes-grid-view');
    const listView = document.getElementById('dishes-table-body');
    
    if (!gridView && !listView) return;
    
    // Проверяем, является ли пользователь администратором
    const isAdmin = Auth.isAdmin && Auth.isAdmin();
    
    // Отображаем в виде сетки
    if (gridView) {
        if (dishes.length === 0) {
            gridView.innerHTML = `
                <div class="no-results" style="grid-column: 1/-1; text-align: center; padding: 40px;">
                    <i class="fas fa-search" style="font-size: 3rem; color: #ccc; margin-bottom: 20px;"></i>
                    <h3>Блюда не найдены</h3>
                    <p>Попробуйте изменить параметры поиска</p>
                    ${isAdmin ? `<button class="btn btn-primary" id="add-first-dish">
                        <i class="fas fa-plus"></i> Добавить первое блюдо
                    </button>` : ''}
                </div>
            `;
            
            // Добавляем обработчик для кнопки добавления первого блюда
            const addFirstBtn = document.getElementById('add-first-dish');
            if (addFirstBtn && dishCRUD) {
                addFirstBtn.addEventListener('click', () => dishCRUD.openAddModal());
            }
            
            return;
        }
        
        gridView.innerHTML = dishes.map(dish => `
            <div class="dish-card" data-id="${dish.id}">
                <div class="dish-image">
                    <img src="${dish.image || 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80'}" 
                         alt="${dish.name}" loading="lazy">
                    <div class="dish-category">${getCategoryLabel(dish.category)}</div>
                    ${isAdmin ? `<div class="dish-admin-badge">
                        <i class="fas fa-crown"></i> ID: ${dish.id}
                    </div>` : ''}
                </div>
                <div class="dish-info">
                    <div class="dish-header">
                        <h3>${dish.name}</h3>
                        <span class="dish-price">${dish.price} ₽</span>
                    </div>
                    <p class="dish-description">${dish.description}</p>
                    <div class="dish-meta">
                        <span class="dish-weight"><i class="fas fa-weight"></i> ${dish.weight} г</span>
                        <span class="dish-calories"><i class="fas fa-fire"></i> ${dish.calories || '~'} ккал</span>
                        ${dish.popularity ? `<span class="dish-popularity"><i class="fas fa-star"></i> ${dish.popularity}</span>` : ''}
                    </div>
                    <div class="dish-actions">
                        <button class="btn btn-outline btn-sm view-details" data-id="${dish.id}">
                            <i class="fas fa-info-circle"></i> Подробнее
                        </button>
                        <button class="btn btn-primary btn-sm add-to-cart" data-id="${dish.id}">
                            <i class="fas fa-cart-plus"></i> В корзину
                        </button>
                        ${isAdmin ? `
                            <button class="btn btn-warning btn-sm edit-dish" data-id="${dish.id}" title="Редактировать">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-danger btn-sm delete-dish" data-id="${dish.id}" title="Удалить">
                                <i class="fas fa-trash"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `).join('');
        
        // Добавляем обработчики для кнопок в сетке
        addDishEventListeners();
    }
    
    // Отображаем в виде таблицы
    if (listView) {
        if (dishes.length === 0) {
            listView.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px;">
                        <i class="fas fa-search" style="font-size: 2rem; color: #ccc; margin-bottom: 20px;"></i>
                        <h3>Блюда не найдены</h3>
                        <p>Попробуйте изменить параметры поиска</p>
                        ${isAdmin ? `<button class="btn btn-primary" id="add-first-dish-table">
                            <i class="fas fa-plus"></i> Добавить первое блюдо
                        </button>` : ''}
                    </td>
                </tr>
            `;
            
            // Добавляем обработчик для кнопки добавления первого блюда
            const addFirstBtn = document.getElementById('add-first-dish-table');
            if (addFirstBtn && dishCRUD) {
                addFirstBtn.addEventListener('click', () => dishCRUD.openAddModal());
            }
            
            return;
        }
        
        listView.innerHTML = dishes.map(dish => `
            <tr>
                <td>
                    <img src="${dish.image || 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=50&q=80'}" 
                         alt="${dish.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">
                </td>
                <td><strong>${dish.name}</strong>${isAdmin ? `<br><small>ID: ${dish.id}</small>` : ''}</td>
                <td>${dish.description.substring(0, 100)}...</td>
                <td>${getCategoryLabel(dish.category)}</td>
                <td>${dish.weight} г</td>
                <td>${dish.price} ₽</td>
                <td>
                    <div class="table-actions">
                        <button class="action-btn view view-details" data-id="${dish.id}" title="Подробнее">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn add-to-cart" data-id="${dish.id}" title="В корзину">
                            <i class="fas fa-cart-plus"></i>
                        </button>
                        ${isAdmin ? `
                            <button class="action-btn edit edit-dish" data-id="${dish.id}" title="Редактировать">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn delete delete-dish" data-id="${dish.id}" title="Удалить">
                                <i class="fas fa-trash"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
        
        // Добавляем обработчики для кнопок в таблице
        addDishEventListeners();
    }
}

// Добавление обработчиков событий для блюд
function addDishEventListeners() {
    // Кнопки "Подробнее"
    document.querySelectorAll('.view-details').forEach(btn => {
        btn.addEventListener('click', function() {
            const dishId = parseInt(this.dataset.id);
            showDishDetails(dishId);
        });
    });
    
    // Кнопки "В корзину"
    document.querySelectorAll('.add-to-cart').forEach(btn => {
        btn.addEventListener('click', function() {
            const dishId = parseInt(this.dataset.id);
            addToCart(dishId);
        });
    });
    
    // Кнопки "Редактировать" (обрабатываются через делегирование в crud.js)
    // Кнопки "Удалить" (обрабатываются через делегирование в crud.js)
}

// Фильтрация блюд
function filterDishes() {
    if (!window.menuData) return;
    
    const searchTerm = document.getElementById('menu-search')?.value.toLowerCase() || '';
    const category = document.getElementById('category-filter')?.value || 'all';
    const sortBy = document.getElementById('sort-by')?.value || 'name';
    
    let filtered = [...window.menuData];
    
    // Фильтрация по поисковому запросу
    if (searchTerm) {
        filtered = filtered.filter(dish => 
            dish.name.toLowerCase().includes(searchTerm) || 
            dish.description.toLowerCase().includes(searchTerm)
        );
    }
    
    // Фильтрация по категории
    if (category !== 'all') {
        filtered = filtered.filter(dish => dish.category === category);
    }
    
    // Сортировка
    filtered.sort((a, b) => {
        switch (sortBy) {
            case 'name':
                return a.name.localeCompare(b.name);
            case 'price-low':
                return a.price - b.price;
            case 'price-high':
                return b.price - a.price;
            case 'popular':
                return (b.popularity || 0) - (a.popularity || 0);
            default:
                return 0;
        }
    });
    
    // Отображаем отфильтрованные блюда
    displayDishes(filtered);
    updatePagination();
}

// Инициализация модального окна
function initDishModal() {
    const modal = document.getElementById('dish-modal');
    const modalClose = document.getElementById('dish-modal-close');
    
    if (modalClose) {
        modalClose.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
    
    // Инициализация счетчика количества
    const decreaseBtn = document.getElementById('decrease-qty');
    const increaseBtn = document.getElementById('increase-qty');
    const quantityInput = document.getElementById('dish-quantity');
    
    if (decreaseBtn && increaseBtn && quantityInput) {
        decreaseBtn.addEventListener('click', () => {
            let value = parseInt(quantityInput.value) || 1;
            if (value > 1) {
                quantityInput.value = value - 1;
            }
        });
        
        increaseBtn.addEventListener('click', () => {
            let value = parseInt(quantityInput.value) || 1;
            if (value < 10) {
                quantityInput.value = value + 1;
            }
        });
        
        quantityInput.addEventListener('change', function() {
            let value = parseInt(this.value) || 1;
            if (value < 1) this.value = 1;
            if (value > 10) this.value = 10;
        });
    }
    
    // Кнопка добавления в корзину из модального окна
    const addToCartBtn = document.getElementById('add-to-cart-modal');
    if (addToCartBtn) {
        addToCartBtn.addEventListener('click', function() {
            const dishId = parseInt(this.dataset.dishId);
            const quantity = parseInt(document.getElementById('dish-quantity').value) || 1;
            addToCart(dishId, quantity);
            modal.classList.remove('active');
        });
    }
}

// Показать детали блюда
function showDishDetails(dishId) {
    const dish = window.menuData?.find(d => d.id === dishId);
    if (!dish) return;
    
    const modal = document.getElementById('dish-modal');
    const modalTitle = document.getElementById('dish-modal-title');
    const dishImage = document.getElementById('modal-dish-image');
    const dishCategory = document.getElementById('modal-dish-category');
    const dishWeight = document.getElementById('modal-dish-weight');
    const dishCalories = document.getElementById('modal-dish-calories');
    const dishDescription = document.getElementById('modal-dish-description');
    const dishIngredients = document.getElementById('modal-dish-ingredients');
    const dishPrice = document.getElementById('modal-dish-price');
    const addToCartBtn = document.getElementById('add-to-cart-modal');
    
    if (!modal) return;
    
    // Заполняем данные
    modalTitle.textContent = dish.name;
    dishImage.src = dish.image || 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80';
    dishImage.alt = dish.name;
    dishCategory.textContent = getCategoryLabel(dish.category);
    dishWeight.textContent = `${dish.weight} г`;
    dishCalories.textContent = `${dish.calories || '~'} ккал`;
    dishDescription.textContent = dish.description;
    dishPrice.textContent = `${dish.price} ₽`;
    
    // Ингредиенты
    if (dish.ingredients && Array.isArray(dish.ingredients)) {
        dishIngredients.innerHTML = dish.ingredients.map(ing => `<li>${ing}</li>`).join('');
    } else {
        dishIngredients.innerHTML = '<li>Информация об ингредиентах отсутствует</li>';
    }
    
    // Устанавливаем ID блюда для кнопки добавления в корзину
    if (addToCartBtn) {
        addToCartBtn.dataset.dishId = dish.id;
    }
    
    // Сбрасываем количество
    const quantityInput = document.getElementById('dish-quantity');
    if (quantityInput) quantityInput.value = 1;
    
    // Показываем модальное окно
    modal.classList.add('active');
}

// Инициализация пагинации
function initPagination() {
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            changePage(-1);
        });
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            changePage(1);
        });
    }
}

// Обновление пагинации
function updatePagination() {
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const pageNumbers = document.getElementById('page-numbers');
    
    if (pageNumbers) {
        pageNumbers.innerHTML = '<span class="page-number active">1</span>';
    }
    
    if (prevBtn) prevBtn.disabled = true;
    if (nextBtn) nextBtn.disabled = window.menuData?.length <= 12;
}

// Изменение страницы
function changePage(direction) {
    // В реальном приложении здесь была бы загрузка данных для следующей страницы
    Notify.info('Пагинация в разработке');
}

// Работа с корзиной
function addToCart(dishId, quantity = 1) {
    const dish = window.menuData?.find(d => d.id === dishId);
    if (!dish) return;
    
    let cart = Storage.get('cart') || [];
    
    // Проверяем, есть ли уже это блюдо в корзине
    const existingItemIndex = cart.findIndex(item => item.id === dishId);
    
    if (existingItemIndex > -1) {
        // Увеличиваем количество
        cart[existingItemIndex].quantity += quantity;
    } else {
        // Добавляем новое блюдо
        cart.push({
            id: dish.id,
            name: dish.name,
            price: dish.price,
            quantity: quantity,
            image: dish.image
        });
    }
    
    // Сохраняем корзину
    Storage.set('cart', cart);
    
    // Обновляем отображение корзины
    updateCartDisplay();
    
    // Показываем уведомление
    Notify.success(`${dish.name} добавлен в корзину!`);
}

// Обновление отображения корзины
function updateCartDisplay() {
    const cart = Storage.get('cart') || [];
    const cartCount = document.getElementById('cart-count');
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkout-btn');
    
    // Обновляем счетчик
    if (cartCount) {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
    }
    
    // Обновляем список товаров
    if (cartItems) {
        if (cart.length === 0) {
            cartItems.innerHTML = '<p class="empty-cart">Корзина пуста</p>';
        } else {
            cartItems.innerHTML = cart.map(item => `
                <div class="cart-item" data-id="${item.id}">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-price">${item.price} ₽ × ${item.quantity}</div>
                    </div>
                    <div class="cart-item-total">${item.price * item.quantity} ₽</div>
                </div>
            `).join('');
        }
    }
    
    // Обновляем итоговую сумму
    if (cartTotal) {
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        cartTotal.textContent = `${total} ₽`;
    }
    
    // Включаем/выключаем кнопку оформления заказа
    if (checkoutBtn) {
        checkoutBtn.disabled = cart.length === 0;
    }
}

// Загрузка корзины из хранилища
function loadCartFromStorage() {
    // Корзина уже загружена в updateCartDisplay
    updateCartDisplay();
}

// Оформление заказа
async function handleCheckout() {
    const cart = Storage.get('cart') || [];
    
    if (cart.length === 0) {
        Notify.error('Корзина пуста');
        return;
    }
    
    // Проверяем авторизацию
    if (!Auth.isAuthenticated()) {
        Notify.warning('Для оформления заказа необходимо войти в систему');
        setTimeout(() => {
            window.location.href = 'auth.html';
        }, 2000);
        return;
    }
    
    try {
        const orderData = {
            items: cart,
            total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
            status: 'new',
            createdAt: new Date().toISOString()
        };
        
        // Здесь должен быть вызов API для создания заказа
        // const response = await API.post(API_CONFIG.ENDPOINTS.ORDERS, orderData);
        
        // Для демонстрации просто показываем уведомление
        Notify.success('Заказ успешно оформлен! Номер заказа: #12345');
        
        // Очищаем корзину
        Storage.remove('cart');
        updateCartDisplay();
        
        // Показываем подтверждение
        setTimeout(() => {
            alert('Спасибо за заказ! Наш менеджер свяжется с вами для подтверждения.');
        }, 1000);
        
    } catch (error) {
        console.error('Ошибка оформления заказа:', error);
        Notify.error('Ошибка при оформлении заказа');
    }
}

// Вспомогательная функция для получения метки категории
function getCategoryLabel(category) {
    const labels = {
        sushi: 'Суши',
        rolls: 'Роллы',
        sashimi: 'Сашими',
        soups: 'Супы',
        drinks: 'Напитки',
        hot: 'Горячие блюда',
        desserts: 'Десерты',
        sets: 'Сеты'
    };
    return labels[category] || category;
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

// Экспорт функций для использования в других файлах
window.filterDishes = filterDishes;
window.displayDishes = displayDishes;
window.updateCartDisplay = updateCartDisplay;