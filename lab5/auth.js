const form = document.querySelector('#auth-form');
const modeSwitch = form.querySelector('.auth-form__switch');
const extraFields = form.querySelector('.auth-form__extra');
const submitButton = form.querySelector('.auth-form__submit');
const statusMessage = form.querySelector('.auth-form__status');
const { login, password, confirmPassword, email, level, consent, mode } = form.elements;
const registrationFields = [confirmPassword, email, level, consent];
const fields = [login, password, ...registrationFields];
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 16;

const requiredMessages = {
    login: 'Введите логин.',
    password: 'Введите пароль.',
    confirmPassword: 'Повторите пароль.',
    email: 'Введите email.',
    level: 'Выберите уровень игры на гитаре.',
    consent: 'Отметьте согласие на обработку данных.',
};

function setFieldError(field, message) {
    const hint = document.getElementById(field.getAttribute('aria-describedby'));
    if (hint.textContent !== message) {
        hint.textContent = message;
    }
    if (message) {
        field.setAttribute('aria-invalid', 'true');
    } else {
        field.removeAttribute('aria-invalid');
    }
}

function getFieldError(field) {
    if (!field.validity.valid) {
        return field === email && !field.validity.valueMissing
            ? 'Укажите email с точкой в домене, например student@example.com.'
            : requiredMessages[field.name];
    }

    if (field === password && mode.value === 'register') {
        const length = field.value.length;
        if (length < MIN_PASSWORD_LENGTH) {
            return 'Минимальная длина пароля — ' + MIN_PASSWORD_LENGTH + ' символов.';
        }
        if (length > MAX_PASSWORD_LENGTH) {
            return 'Максимальная длина пароля — ' + MAX_PASSWORD_LENGTH + ' символов.';
        }
    }

    if (field === confirmPassword && field.value !== password.value) {
        return 'Пароли не совпадают.';
    }
    return '';
}

function validateField(field) {
    const message = getFieldError(field);
    setFieldError(field, message);
    return message === '';
}

function updateMode() {
    const registering = mode.value === 'register';
    extraFields.hidden = !registering;
    extraFields.disabled = !registering;
    password.autocomplete = registering ? 'new-password' : 'current-password';
    submitButton.textContent = registering ? 'Зарегистрироваться' : 'Войти';
    statusMessage.textContent = '';

    if (password.value) {
        validateField(password);
    }
    if (registering && confirmPassword.value) {
        validateField(confirmPassword);
    }
    if (!registering) {
        for (const field of registrationFields) {
            setFieldError(field, '');
        }
    }
}

modeSwitch.addEventListener('change', () => {
    modeSwitch.classList.add('auth-form__switch--animated');
    updateMode();
});
updateMode();

for (const field of fields) {
    const eventType = field === level || field === consent ? 'change' : 'input';
    field.addEventListener(eventType, () => {
        statusMessage.textContent = '';
        validateField(field);

        if (field === password && confirmPassword.willValidate
            && (confirmPassword.value || confirmPassword.hasAttribute('aria-invalid'))) {
            validateField(confirmPassword);
        }
    });
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitButton.disabled) {
        return;
    }
    statusMessage.textContent = '';

    const invalidFields = fields.filter((field) => field.willValidate && !validateField(field));
    if (invalidFields.length > 0) {
        invalidFields[0].focus();
        return;
    }

    const selectedMode = mode.value;
    const data = {
        login: login.value,
        password: password.value,
    };
    if (selectedMode === 'register') {
        data.email = email.value;
        data.level = level.value;
        data.consent = consent.checked;
    }

    const modeFields = modeSwitch.closest('fieldset');
    modeFields.disabled = true;
    submitButton.disabled = true;
    for (const field of fields) {
        field.disabled = true;
    }
    statusMessage.textContent = 'Отправляем данные…';

    try {
        await fetch('http://127.0.0.1:8000/' + selectedMode, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(10000),
        });

        form.reset();
        mode.value = selectedMode;
        updateMode();
        statusMessage.textContent = 'POST-запрос отправлен.';
    } catch (error) {
        statusMessage.textContent = error.name === 'TimeoutError'
            ? 'Сервер не ответил вовремя. Повторите попытку.'
            : 'Не удалось отправить данные. Проверьте, запущен ли mock-сервер.';
    } finally {
        for (const field of fields) {
            field.disabled = false;
        }
        modeFields.disabled = false;
        submitButton.disabled = false;
    }
});
