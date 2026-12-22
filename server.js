const express = require('express');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const app = express();
const PORT = 3000;

// Load CSV once at startup
const csvPath = path.join(__dirname, 'data', 'dishes.csv');
const raw = fs.readFileSync(csvPath, 'utf8');
const dishes = parse(raw, { columns: true, skip_empty_lines: true }).map(d => ({
  ...d,
  price: Number(d.price),
  prep_minutes: Number(d.prep_minutes),
  rating: Number(d.rating),
  spice_level: Number(d.spice_level),
  jain_friendly: d.jain_friendly === 'True',
  allergens: d.allergens ? d.allergens.split(';').filter(Boolean) : [],
}));

console.log(`Loaded ${dishes.length} dishes`);

// GET /api/dishes?search=&veg=&jain=&maxSpice=&excludeAllergens=a,b&restaurant=
app.get('/api/dishes', (req, res) => {
  let result = dishes;
  const { search, veg, jain, maxSpice, excludeAllergens, restaurant } = req.query;

  if (search) {
    const q = search.toLowerCase();
    result = result.filter(d => d.name.toLowerCase().includes(q));
  }
  if (veg && veg !== 'any') {
    result = result.filter(d => d.veg_type === veg);
  }
  if (jain === 'true') {
    result = result.filter(d => d.jain_friendly);
  }
  if (maxSpice !== undefined && maxSpice !== '') {
    result = result.filter(d => d.spice_level <= Number(maxSpice));
  }
  if (excludeAllergens) {
    const bad = excludeAllergens.split(',').filter(Boolean);
    result = result.filter(d => !d.allergens.some(a => bad.includes(a)));
  }
  if (restaurant) {
    result = result.filter(d => d.restaurant_id === restaurant);
  }

  res.json({ count: result.length, dishes: result });
});

// Distinct restaurants
app.get('/api/restaurants', (req, res) => {
  const ids = [...new Set(dishes.map(d => d.restaurant_id))].sort();
  res.json(ids);
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => console.log(`http://localhost:${PORT}`));