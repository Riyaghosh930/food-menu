const els = {
  search: document.getElementById('search'),
  veg: document.getElementById('veg'),
  jain: document.getElementById('jain'),
  maxSpice: document.getElementById('maxSpice'),
  spiceVal: document.getElementById('spiceVal'),
  restaurant: document.getElementById('restaurant'),
  grid: document.getElementById('grid'),
  summary: document.getElementById('summary'),
  reset: document.getElementById('reset'),
  allergenBoxes: [...document.querySelectorAll('.allergens input')],
};

// Load restaurants once
fetch('/api/restaurants')
  .then(r => r.json())
  .then(ids => {
    for (const id of ids) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id;
      els.restaurant.appendChild(opt);
    }
  });

async function load() {
  const params = new URLSearchParams();
  if (els.search.value) params.set('search', els.search.value);
  if (els.veg.value !== 'any') params.set('veg', els.veg.value);
  if (els.jain.checked) params.set('jain', 'true');
  params.set('maxSpice', els.maxSpice.value);
  if (els.restaurant.value) params.set('restaurant', els.restaurant.value);

  const excluded = els.allergenBoxes.filter(b => b.checked).map(b => b.value);
  if (excluded.length) params.set('excludeAllergens', excluded.join(','));

  const res = await fetch('/api/dishes?' + params.toString());
  const data = await res.json();

  els.summary.textContent = `${data.count} dish${data.count === 1 ? '' : 'es'} match your filters`;
  render(data.dishes);
}

function spiceDots(level) {
  return '●'.repeat(level) + '○'.repeat(5 - level);
}

function render(dishes) {
  els.grid.innerHTML = '';
  for (const d of dishes) {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <h3>${escapeHtml(d.name)}</h3>
      <div class="meta">
        ${d.veg_type === 'veg' ? '<span class="badge veg">VEG</span>' : ''}
        ${d.veg_type === 'nonveg' ? '<span class="badge nonveg">NON-VEG</span>' : ''}
        ${d.veg_type === 'egg' ? '<span class="badge egg">EGG</span>' : ''}
        ${d.jain_friendly ? '<span class="badge jain">JAIN</span>' : ''}
      </div>
      <div class="meta">${d.restaurant_id} · ${d.prep_minutes} min · ★ ${d.rating}</div>
      <div class="meta"><span class="spice" title="spice ${d.spice_level}/5">${spiceDots(d.spice_level)}</span></div>
      <div class="meta">${d.allergens.length ? '⚠ ' + d.allergens.join(', ') : 'no allergens'}</div>
      <div class="price">₹${d.price}</div>
    `;
    els.grid.appendChild(card);
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Wire up events
els.search.addEventListener('input', debounce(load, 200));
els.veg.addEventListener('change', load);
els.jain.addEventListener('change', load);
els.maxSpice.addEventListener('input', () => {
  els.spiceVal.textContent = els.maxSpice.value;
  load();
});
els.restaurant.addEventListener('change', load);
els.allergenBoxes.forEach(b => b.addEventListener('change', load));
els.reset.addEventListener('click', () => {
  els.search.value = '';
  els.veg.value = 'any';
  els.jain.checked = false;
  els.maxSpice.value = 5;
  els.spiceVal.textContent = '5';
  els.restaurant.value = '';
  els.allergenBoxes.forEach(b => (b.checked = false));
  load();
});

function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// Initial load
load();