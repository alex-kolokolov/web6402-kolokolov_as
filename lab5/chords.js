const REFRESH_INTERVAL_MS = 30_000;
const REQUEST_TIMEOUT_MS = 10_000;
const tableBody = document.querySelector('#chord-table tbody');
const tableStatus = document.querySelector('#chord-table-status');
const refreshButton = document.querySelector('#chord-table-refresh');
let lastUpdated = '';
let refreshTimer;

function isChord(chord) {
    return chord !== null
        && typeof chord === 'object'
        && typeof chord.name === 'string'
        && typeof chord.notes === 'string'
        && Number.isInteger(chord.strings)
        && typeof chord.type === 'string'
        && typeof chord.fingering === 'string';
}

function renderChords(chords) {
    const rows = chords.map(({ name, notes, strings, type, fingering }) => {
        const row = document.createElement('tr');
        const titleCell = document.createElement('th');
        titleCell.scope = 'row';
        titleCell.className = 'chord-table__cell chord-table__cell--row-heading';
        const title = document.createElement('strong');
        title.textContent = name;
        titleCell.append(title, ' — ' + notes);
        row.append(titleCell);

        const stringsCell = row.insertCell();
        stringsCell.className = 'chord-table__cell chord-table__cell--right';
        stringsCell.textContent = strings;

        const typeCell = row.insertCell();
        typeCell.className = 'chord-table__cell chord-table__cell--center';
        typeCell.textContent = type;

        const fingeringCell = row.insertCell();
        fingeringCell.className = 'chord-table__cell chord-table__cell--center';
        const code = document.createElement('code');
        code.textContent = fingering;
        fingeringCell.append(code);

        return row;
    });

    tableBody.replaceChildren(...rows);
}

function showError(message) {
    const retrySeconds = REFRESH_INTERVAL_MS / 1000;
    const updated = lastUpdated ? ' Последнее обновление в ' + lastUpdated + '.' : '';
    tableStatus.textContent = message + ' Повтор через ' + retrySeconds + ' сек.' + updated;
}

async function refreshChords() {
    clearTimeout(refreshTimer);
    refreshButton.disabled = true;
    tableStatus.textContent = 'Загружаем аккорды…';
    try {
        const response = await fetch('http://127.0.0.1:8000/chords', {
            cache: 'no-store',
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!response.ok) {
            showError('Ошибка загрузки таблицы (HTTP ' + response.status + ').');
            return;
        }

        const result = await response.json();
        if (!Array.isArray(result?.data) || !result.data.every(isChord)) {
            showError('Сервер вернул таблицу в неожиданном формате.');
            return;
        }

        renderChords(result.data);
        lastUpdated = new Date().toLocaleTimeString('ru-RU');
        const emptyMessage = result.data.length === 0 ? 'Список аккордов пуст. ' : '';
        tableStatus.textContent = emptyMessage + 'Обновлено в ' + lastUpdated + '.';
    } catch (error) {
        if (error.name === 'TimeoutError') {
            showError('Сервер не ответил вовремя.');
        } else if (error instanceof SyntaxError) {
            showError('Сервер вернул некорректный JSON.');
        } else {
            showError('Не удалось загрузить таблицу. Проверьте, запущен ли mock-сервер.');
        }
    } finally {
        refreshButton.disabled = false;
        refreshTimer = setTimeout(refreshChords, REFRESH_INTERVAL_MS);
    }
}

refreshButton.addEventListener('click', refreshChords);
refreshChords();
