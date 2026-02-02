let essencesData = [];
let valuesData = null;
let localizationData = {};
let localizationUI = {};
let currentLang = localStorage.getItem('appLang') || 'en';

let activeFilters = {
    rarity: null,
    attribute_1: null,
    attribute_2: null,
    passive_skill: null,
    status: 'all'
};

function t(key) {
    return localizationData[key] || localizationUI[key] || key;
}

function updateUILang() {
    document.getElementById('lbl-filters').textContent = t('filters');
    document.getElementById('lbl-rarity').textContent = t('rarity');
    document.getElementById('lbl-attr1').textContent = t('attr1');
    document.getElementById('lbl-attr2').textContent = t('attr2');
    document.getElementById('lbl-skill').textContent = t('skill');
    document.getElementById('lbl-status').textContent = t('status');
    document.getElementById('lbl-all').textContent = t('all');
    document.getElementById('lbl-collected').textContent = t('collected');
    document.getElementById('lbl-missing').textContent = t('missing');
}

function saveState() {
    const state = {};
    essencesData.forEach(essence => {
        state[essence.id] = {
            collected: essence.collected,
            count: essence.count
        };
    });
    localStorage.setItem('akef-essence-tracker', JSON.stringify(state));
}

function loadState(data) {
    const saved = localStorage.getItem('akef-essence-tracker');
    if (saved) {
        const parsed = JSON.parse(saved);
        data.forEach(item => {
            if (parsed[item.id]) {
                item.collected = parsed[item.id].collected;
                item.count = parsed[item.id].count;
            }
        });
    }
    return data;
}

function renderStars(rarity) {
    let starsHTML = '';
    for (let i = 1; i <= 6; i++) {
        const className = i <= rarity ? 'star' : 'star empty';
        starsHTML += `<svg class="${className}" viewBox="0 0 24 24"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>`;
    }
    return starsHTML;
}

function renderFilterButtons() {
    const attr1Container = document.getElementById('filter-attr1');
    const attr2Container = document.getElementById('filter-attr2');
    const skillContainer = document.getElementById('filter-skill');

    attr1Container.innerHTML = '';
    attr2Container.innerHTML = '';
    skillContainer.innerHTML = '';

    const createBtn = (value, type) => {
        const btn = document.createElement('div');
        btn.className = 'filter-option';
        btn.dataset.filter = type;
        btn.dataset.value = value;
        
        let displayValue = value;
        if (value === "") displayValue = t('none');
        else displayValue = t(value);

        btn.textContent = displayValue;
        btn.addEventListener('click', () => handleFilterClick(type, value));
        return btn;
    };

    valuesData.attribute_1.forEach(val => attr1Container.appendChild(createBtn(val, 'attribute_1')));
    
    const attr2Values = [...valuesData.attribute_2];
    attr2Values.unshift("");
    attr2Values.forEach(val => attr2Container.appendChild(createBtn(val, 'attribute_2')));

    valuesData.passive_skill.forEach(val => skillContainer.appendChild(createBtn(val, 'passive_skill')));
}

function handleFilterClick(type, value) {
    if (type === 'status') {
        document.querySelectorAll(`.filter-option[data-filter="status"]`).forEach(opt => {
            opt.classList.toggle('active', opt.dataset.value === value);
        });
        activeFilters.status = value;
    } else {
        const options = document.querySelectorAll(`.filter-option[data-filter="${type}"]`);
        const clickedOption = Array.from(options).find(opt => opt.dataset.value === String(value));
        
        if (activeFilters[type] === String(value)) {
            activeFilters[type] = null;
            if (clickedOption) clickedOption.classList.remove('active');
        } else {
            activeFilters[type] = String(value);
            options.forEach(opt => opt.classList.remove('active'));
            if (clickedOption) clickedOption.classList.add('active');
        }
    }
    renderEssences();
}

function getFilteredEssences() {
    return essencesData.filter(essence => {
        if (activeFilters.rarity && essence.rarity !== parseInt(activeFilters.rarity)) return false;
        if (activeFilters.attribute_1 !== null) {
            if (String(essence.attribute_1) !== activeFilters.attribute_1) return false;
        }
        if (activeFilters.attribute_2 !== null) {
            if (activeFilters.attribute_2 === "") {
                if (essence.attribute_2 && essence.attribute_2 !== "") return false;
            } else {
                if (String(essence.attribute_2) !== activeFilters.attribute_2) return false;
            }
        }
        if (activeFilters.passive_skill !== null) {
            if (String(essence.passive_skill) !== activeFilters.passive_skill) return false;
        }
        if (activeFilters.status === 'collected' && !essence.collected) return false;
        if (activeFilters.status === 'missing' && essence.collected) return false;
        return true;
    });
}

function renderEssenceCard(essence) {
    const imgUrl = `./images/${essence.id}.png`;
    
    return `
        <div class="essence-card ${essence.collected ? 'collected' : ''} rarity-${essence.rarity}" 
             data-id="${essence.id}">
            <div class="essence-image">
                <img src="${imgUrl}" alt="${essence.name}">
            </div>
            <div class="essence-content">
                <div class="essence-header">
                    <div class="essence-name">${essence.name}</div>
                    <div class="essence-rarity">
                        ${renderStars(essence.rarity)}
                    </div>
                </div>
                <div class="essence-stats">
                    <div class="stat-row">
                        <span class="stat-name">${t('attr1')}</span>
                        <span class="stat-value">${t(essence.attribute_1)}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-name">${t('attr2')}</span>
                        <span class="stat-value">${essence.attribute_2 ? t(essence.attribute_2) : "-"}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-name">${t('skill')}</span>
                        <span class="stat-value">${t(essence.passive_skill)}</span>
                    </div>
                </div>
            </div>
            <div class="essence-footer">
                <div class="collected-toggle" onclick="toggleCollected('${essence.id}')">
                    <div class="toggle-switch-small"></div>
                    <span class="collected-toggle-label">${t('collected')}</span>
                </div>
                <div class="counter">
                    <div class="counter-button" onclick="updateCount('${essence.id}', -1)">
                        <svg viewBox="0 0 24 24"><path d="M19 13H5V11H19V13Z"/></svg>
                    </div>
                    <div class="counter-value">${essence.count}</div>
                    <div class="counter-button" onclick="updateCount('${essence.id}', 1)">
                        <svg viewBox="0 0 24 24"><path d="M19 13H13V19H11V13H5V11H11V5H13V11H19V13Z"/></svg>
                    </div>
                    <span class="counter-label">${t('qty')}</span>
                </div>
            </div>
        </div>
    `;
}

function renderEssences() {
    const container = document.getElementById('essencesList');
    const filtered = getFilteredEssences();

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state">${t('empty')}</div>`;
        return;
    }

    container.innerHTML = filtered.map(renderEssenceCard).join('');
}

window.toggleCollected = function(id) {
    const essence = essencesData.find(e => e.id === id);
    if (essence) {
        essence.collected = !essence.collected;
        if (essence.collected && essence.count === 0) essence.count = 1;
        if (!essence.collected) essence.count = 0;
        saveState();
        renderEssences();
    }
};

window.updateCount = function(id, change) {
    const essence = essencesData.find(e => e.id === id);
    if (essence) {
        const newCount = essence.count + change;
        if (newCount < 0) return;
        
        essence.count = newCount;
        if (essence.count > 0) essence.collected = true;
        else if (essence.count === 0) essence.collected = false;
        
        saveState();
        renderEssences();
    }
};

async function loadLocalizationData(lang) {
    try {
        const res = await fetch(`./data/localization/${lang}_values.json`);
        if (!res.ok) throw new Error('Lang file not found');
        localizationData = await res.json();
    } catch (e) {
        console.error('Localization failed, falling back to keys', e);
        localizationData = {};
    }

    try {
        const res = await fetch(`./data/localization/${lang}_ui.json`);
        if (!res.ok) throw new Error('Lang file not found');
        localizationUI = await res.json();
    } catch (e) {
        console.error('Localization failed, falling back to keys', e);
        localizationUI = {};
    }
}

async function init() {
    try {
        const valuesRes = await fetch('./data/endfield_values.json');
        if (!valuesRes.ok) throw new Error('Failed to load values');
        valuesData = await valuesRes.json();

        const weaponsRes = await fetch('./data/endfield_weapons.json');
        if (!weaponsRes.ok) throw new Error('Failed to load weapons');
        const rawWeapons = await weaponsRes.json();

        essencesData = rawWeapons.map(w => ({
            ...w,
            collected: false,
            count: 0
        }));

        essencesData = loadState(essencesData);

        await loadLocalizationData(currentLang);
        updateUILang();
        renderFilterButtons();

        document.getElementById('langSwitch').value = currentLang;
        document.getElementById('langSwitch').addEventListener('change', async (e) => {
            currentLang = e.target.value;
            localStorage.setItem('appLang', currentLang);
            await loadLocalizationData(currentLang);
            updateUILang();
            renderFilterButtons();
            renderEssences();
        });

        document.querySelectorAll('#filter-rarity .filter-option').forEach(opt => {
            opt.addEventListener('click', () => handleFilterClick('rarity', opt.dataset.value));
        });
        
        document.querySelectorAll('.filter-option[data-filter="status"]').forEach(opt => {
            opt.addEventListener('click', () => handleFilterClick('status', opt.dataset.value));
        });

        renderEssences();

    } catch (error) {
        console.error(error);
        document.getElementById('essencesList').innerHTML = `
            <div class="empty-state" style="color: #ff6b6b;">
                ${localizationUI.error}
            </div>
        `;
    }
}

document.addEventListener('DOMContentLoaded', init);