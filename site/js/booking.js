// booking.js - Модуль бронирования столика

class BookingSystem {
    constructor() {
        this.modal = null;
        this.form = null;
        this.init();
    }

    init() {
        // Ждем загрузки DOM
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setup());
        } else {
            this.setup();
        }
    }

    setup() {
        this.createModal();
        this.attachEventListeners();
        this.setupPhoneMask();
    }

    // Создание HTML модального окна
    createModal() {
        const modalHTML = `
            <div class="modal-overlay" id="bookingModal">
                <div class="modal">
                    <button class="modal__close" aria-label="Закрыть">&times;</button>
                    <h2 class="modal__title">Забронировать столик</h2>
                    <p class="modal__subtitle">Заполните форму и мы свяжемся с вами для подтверждения</p>
                    
                    <form class="booking-form" id="bookingForm" novalidate>
                        <div class="form-group">
                            <label for="bookingName" class="form-label">Ваше имя *</label>
                            <input type="text" id="bookingName" name="name" class="form-input" 
                                   required placeholder="Иван Иванов" autocomplete="name">
                            <span class="form-error" id="nameError"></span>
                        </div>
                        
                        <div class="form-group">
                            <label for="bookingPhone" class="form-label">Телефон *</label>
                            <input type="tel" id="bookingPhone" name="phone" class="form-input" 
                                   required placeholder="+7 (___) ___-__-__" autocomplete="tel">
                            <span class="form-error" id="phoneError"></span>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="bookingDate" class="form-label">Дата *</label>
                                <input type="date" id="bookingDate" name="date" class="form-input" required>
                                <span class="form-error" id="dateError"></span>
                            </div>
                            
                            <div class="form-group">
                                <label for="bookingTime" class="form-label">Время *</label>
                                <input type="time" id="bookingTime" name="time" class="form-input" required>
                                <span class="form-error" id="timeError"></span>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="bookingGuests" class="form-label">Количество гостей *</label>
                            <select id="bookingGuests" name="guests" class="form-input" required>
                                <option value="">Выберите количество</option>
                                <option value="1">1 человек</option>
                                <option value="2">2 человека</option>
                                <option value="3">3 человека</option>
                                <option value="4">4 человека</option>
                                <option value="5">5 человек</option>
                                <option value="6">6 человек</option>
                                <option value="7+">Более 6</option>
                            </select>
                            <span class="form-error" id="guestsError"></span>
                        </div>
                        
                        <div class="form-group">
                            <label for="bookingComment" class="form-label">Комментарий</label>
                            <textarea id="bookingComment" name="comment" class="form-input" 
                                      rows="3" placeholder="Особые пожелания..."></textarea>
                        </div>
                        
                        <button type="submit" class="btn btn--primary btn--full" id="submitBtn">
                            <span class="btn-text">Забронировать</span>
                            <span class="btn-loader" style="display:none;">Отправка...</span>
                        </button>
                    </form>
                    
                    <div class="booking-success" id="bookingSuccess" style="display: none;">
                        <div class="success-icon">✓</div>
                        <h3>Заявка отправлена!</h3>
                        <p>Мы свяжемся с вами в ближайшее время для подтверждения бронирования.</p>
                        <button class="btn btn--primary" id="closeSuccessBtn">Закрыть</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);

        this.modal = document.getElementById('bookingModal');
        this.form = document.getElementById('bookingForm');

        // Устанавливаем минимальную дату (сегодня)
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('bookingDate').min = today;

        // Устанавливаем минимальное время (текущее + 30 минут)
        this.setMinTime();
    }

    setMinTime() {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 30);
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        document.getElementById('bookingTime').min = `${hours}:${minutes}`;
    }

    attachEventListeners() {
        // Открытие модального окна
        document.querySelectorAll('[data-open-booking]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.open();
            });
        });

        // Кнопки с onclick (для обратной совместимости)
        document.querySelectorAll('button[onclick*="openBookingModal"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.open();
            });
        });

        // Закрытие по крестику
        this.modal.querySelector('.modal__close').addEventListener('click', () => this.close());

        // Закрытие по клику вне модального окна
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.close();
            }
        });

        // Закрытие по Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen()) {
                this.close();
            }
        });

        // Отправка формы
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));

        // Закрытие после успеха
        document.getElementById('closeSuccessBtn').addEventListener('click', () => this.close());

        // Валидация в реальном времени
        this.form.querySelectorAll('.form-input').forEach(input => {
            input.addEventListener('blur', () => this.validateField(input));
            input.addEventListener('input', () => this.clearError(input));
        });
    }

    setupPhoneMask() {
        const phoneInput = document.getElementById('bookingPhone');

        phoneInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');

            if (value.length > 0) {
                if (value[0] === '7' || value[0] === '8') {
                    value = value.substring(1);
                }

                let formattedValue = '+7';
                if (value.length > 0) {
                    formattedValue += ' (' + value.substring(0, 3);
                }
                if (value.length >= 3) {
                    formattedValue += ') ' + value.substring(3, 6);
                }
                if (value.length >= 6) {
                    formattedValue += '-' + value.substring(6, 8);
                }
                if (value.length >= 8) {
                    formattedValue += '-' + value.substring(8, 10);
                }

                e.target.value = formattedValue;
            }
        });
    }

    open() {
        this.modal.classList.add('modal--open');
        document.body.style.overflow = 'hidden';

        // Сброс формы
        this.form.reset();
        this.form.style.display = 'block';
        document.getElementById('bookingSuccess').style.display = 'none';
        this.setMinTime();

        // Фокус на первое поле
        setTimeout(() => {
            document.getElementById('bookingName').focus();
        }, 100);
    }

    close() {
        this.modal.classList.remove('modal--open');
        document.body.style.overflow = '';

        // Сброс ошибок
        this.form.querySelectorAll('.form-error').forEach(error => {
            error.textContent = '';
        });

        this.form.querySelectorAll('.form-input').forEach(input => {
            input.classList.remove('form-input--error');
        });
    }

    isOpen() {
        return this.modal.classList.contains('modal--open');
    }

    validateField(input) {
        const value = input.value.trim();
        const id = input.id;
        let isValid = true;
        let errorMessage = '';

        if (input.hasAttribute('required') && !value) {
            isValid = false;
            errorMessage = 'Это поле обязательно для заполнения';
        } else if (id === 'bookingPhone') {
            const phoneRegex = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;
            if (!phoneRegex.test(value)) {
                isValid = false;
                errorMessage = 'Введите корректный номер телефона';
            }
        } else if (id === 'bookingName') {
            if (value.length < 2) {
                isValid = false;
                errorMessage = 'Имя должно содержать минимум 2 символа';
            }
        }

        if (!isValid) {
            this.showError(input, errorMessage);
        } else {
            this.clearError(input);
        }

        return isValid;
    }

    showError(input, message) {
        input.classList.add('form-input--error');
        const errorElement = document.getElementById(idToErrorId(input.id));
        if (errorElement) {
            errorElement.textContent = message;
        }
    }

    clearError(input) {
        input.classList.remove('form-input--error');
        const errorElement = document.getElementById(idToErrorId(input.id));
        if (errorElement) {
            errorElement.textContent = '';
        }
    }

    validateForm() {
        let isValid = true;
        const inputs = this.form.querySelectorAll('.form-input[required]');

        inputs.forEach(input => {
            if (!this.validateField(input)) {
                isValid = false;
            }
        });

        return isValid;
    }

    async handleSubmit(e) {
        e.preventDefault();

        if (!this.validateForm()) {
            // Фокус на первое ошибочное поле
            const firstError = this.form.querySelector('.form-input--error');
            if (firstError) {
                firstError.focus();
            }
            return;
        }

        // Собираем данные
        const formData = {
            name: document.getElementById('bookingName').value.trim(),
            phone: document.getElementById('bookingPhone').value.trim(),
            date: document.getElementById('bookingDate').value,
            time: document.getElementById('bookingTime').value,
            guests: document.getElementById('bookingGuests').value,
            comment: document.getElementById('bookingComment').value.trim(),
            timestamp: new Date().toISOString()
        };

        // Показываем загрузку
        this.setLoading(true);

        try {
            // Отправка на сервер (замените на ваш endpoint)
            await this.sendToServer(formData);

            // Показываем успех
            this.showSuccess();

            // Логирование (для отладки)
            console.log('Бронирование успешно:', formData);

        } catch (error) {
            console.error('Ошибка бронирования:', error);
            alert('Произошла ошибка при бронировании. Пожалуйста, попробуйте позже или позвоните нам.');
        } finally {
            this.setLoading(false);
        }
    }

    async sendToServer(data) {
        // ИМИТАЦИЯ ОТПРАВКИ НА СЕРВЕР
        // Замените этот код на реальный fetch запрос:
        /*
        const response = await fetch('/api/booking', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error('Server error');
        }

        return await response.json();
        */

        // Имитация задержки сети
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                // Имитируем успешную отправку
                resolve({ success: true, bookingId: Date.now() });
            }, 1500);
        });
    }

    showSuccess() {
        this.form.style.display = 'none';
        document.getElementById('bookingSuccess').style.display = 'block';
    }

    setLoading(isLoading) {
        const submitBtn = document.getElementById('submitBtn');
        const btnText = submitBtn.querySelector('.btn-text');
        const btnLoader = submitBtn.querySelector('.btn-loader');

        if (isLoading) {
            submitBtn.disabled = true;
            btnText.style.display = 'none';
            btnLoader.style.display = 'inline';
        } else {
            submitBtn.disabled = false;
            btnText.style.display = 'inline';
            btnLoader.style.display = 'none';
        }
    }
}

// Вспомогательная функция для преобразования ID
function idToErrorId(inputId) {
    const map = {
        'bookingName': 'nameError',
        'bookingPhone': 'phoneError',
        'bookingDate': 'dateError',
        'bookingTime': 'timeError',
        'bookingGuests': 'guestsError'
    };
    return map[inputId] || '';
}

// Глобальные функции для обратной совместимости
function openBookingModal() {
    if (!window.bookingSystem) {
        window.bookingSystem = new BookingSystem();
    }
    window.bookingSystem.open();
}

function closeBookingModal() {
    if (window.bookingSystem) {
        window.bookingSystem.close();
    }
}

// Инициализация при загрузке
window.bookingSystem = new BookingSystem();