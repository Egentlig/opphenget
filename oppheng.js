const archive = document.querySelector('#archive');
const cardTemplate = document.querySelector('#card');
const searchField = document.querySelector('#search');
const statusMessage = document.querySelector('#status');
const retry = document.querySelector('#retry');
const random = document.querySelector('#random');
const dialog = document.querySelector('dialog');
const another = document.querySelector('#another');
const copy = document.querySelector('#copy');
const link = document.querySelector('#link');

const timeZone = 'Europe/Oslo';
const monthFormat = new Intl.DateTimeFormat('nb-NO', {timeZone, month: 'long', year: 'numeric'});
const dayFormat = new Intl.DateTimeFormat('nb-NO', {timeZone, day: 'numeric', month: 'short'});
const timestampFormat = new Intl.DateTimeFormat('nb-NO', {timeZone, dateStyle: 'long', timeStyle: 'short'});
let entries = [];
let matches = [];
let selected;

function createMonth(month) {
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.className = 'ds-heading';
    heading.textContent = month;
    const grid = document.createElement('div');
    grid.className = 'grid';
    section.append(heading, grid);
    archive.append(section);
    return grid;
}

function displayEntry(container, entry, formatter) {
    container.querySelector('.number').textContent = entry.number;
    container.querySelector('.expression').textContent = entry.message;
    const time = container.querySelector('time');
    time.dateTime = entry.created;
    time.textContent = formatter.format(entry.date);
}

function render() {
    const query = searchField.value.trim().toLocaleLowerCase('nb-NO');
    matches = entries.filter(entry => entry.message.toLocaleLowerCase('nb-NO').includes(query));
    archive.replaceChildren();
    let currentMonth;
    let grid;
    for (const entry of matches) {
        const month = monthFormat.format(entry.date);
        if (month !== currentMonth) {
            currentMonth = month;
            grid = createMonth(month);
        }
        const card = cardTemplate.content.firstElementChild.cloneNode(true);
        card.href = entry.hash;
        displayEntry(card, entry, dayFormat);
        grid.append(card);
    }
    document.querySelector('#count').textContent = matches.length;
    random.disabled = matches.length === 0;
    statusMessage.classList.toggle('ds-sr-only', matches.length > 0);
    statusMessage.textContent = matches.length ? `${matches.length} oppheng` :
        entries.length ? 'Ingen treff. Prøv et annet søk.' : 'Ingen registrerte oppheng ennå.';
}

function showEntry(entry) {
    selected = entry;
    displayEntry(dialog, entry, timestampFormat);
    document.querySelector('#registration').textContent = `Registrert av ${entry.username} i chatten til ${entry.channel}`;
    dialog.querySelector('.details').scrollTop = 0;
    copy.textContent = 'Kopier lenke';
    copy.hidden = false;
    link.hidden = true;
    link.href = entry.hash;
    another.hidden = matches.length < 2;
    if (!dialog.open) {
        dialog.showModal();
        dialog.focus();
    }
}

function showRandom() {
    const choices = matches.filter(entry => entry !== selected);
    const entry = choices[Math.floor(Math.random() * choices.length)] || matches[0];
    history.replaceState(null, '', entry.hash);
    showEntry(entry);
}

function openLinkedEntry() {
    const entry = entries.find(candidate => candidate.hash === location.hash);
    if (entry) showEntry(entry);
    else dialog.close();
}

async function copyLink() {
    const url = link.href;
    try {
        await navigator.clipboard.writeText(url);
        if (link.href === url) copy.textContent = 'Lenke kopiert';
    } catch {
        if (link.href === url) {
            copy.hidden = true;
            link.hidden = false;
            link.focus();
        }
    }
}

async function loadEntries() {
    retry.hidden = true;
    statusMessage.textContent = 'Henter oppheng …';
    try {
        const response = await fetch('https://api.j4d.dev/v0/twitch/community-entry/oppheng');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const registrations = await response.json();
        entries = registrations
            .sort((a, b) => Date.parse(b.created) - Date.parse(a.created))
            .map((entry, index) => ({
                ...entry,
                date: new Date(entry.created),
                number: `#${String(registrations.length - index).padStart(3, '0')}`,
                hash: `#oppheng-${entry.created}`
            }));
        render();
        searchField.disabled = false;
        openLinkedEntry();
    } catch (error) {
        console.error(error);
        statusMessage.textContent = 'Kunne ikke hente oppheng.';
        retry.hidden = false;
    }
}

dialog.addEventListener('close', () => {
    if (location.hash.startsWith('#oppheng-')) {
        history.replaceState(null, '', location.pathname + location.search);
    }
});
window.addEventListener('hashchange', openLinkedEntry);
searchField.addEventListener('input', render);
random.addEventListener('click', showRandom);
another.addEventListener('click', showRandom);
copy.addEventListener('click', copyLink);
retry.addEventListener('click', loadEntries);
loadEntries();
