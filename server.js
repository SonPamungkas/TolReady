const express = require('express');
const path = require('path');
const { Firestore } = require('@google-cloud/firestore');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 8080;
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || 'gdp-event-kz7f6a';
const MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';

// Data Rute Tol Populer (Surabaya & Trans Jawa) - Golongan I
const TOLL_ROUTES = {
  'sby-mlg': {
    id: 'sby-mlg',
    name: 'Surabaya (Waru) → Malang (Singosari)',
    origin: 'Gerbang Tol Waru, Sidoarjo',
    destination: 'Gerbang Tol Singosari, Malang',
    originCoord: { lat: -7.3547, lng: 112.7289 },
    destCoord: { lat: -7.8925, lng: 112.6656 },
    distanceKm: 88,
    durationMin: 75,
    baseTariff: 57500,
    gates: 'Waru → Gempol → Pandaan → Singosari'
  },
  'sby-mjk': {
    id: 'sby-mjk',
    name: 'Surabaya (Waru) → Mojokerto',
    origin: 'Gerbang Tol Waru, Sidoarjo',
    destination: 'Gerbang Tol Mojokerto Barat',
    originCoord: { lat: -7.3547, lng: 112.7289 },
    destCoord: { lat: -7.4561, lng: 112.4342 },
    distanceKm: 42,
    durationMin: 35,
    baseTariff: 39000,
    gates: 'Waru → Krian → Mojokerto'
  },
  'sby-probolinggo': {
    id: 'sby-probolinggo',
    name: 'Surabaya (Waru) → Probolinggo Timur',
    origin: 'Gerbang Tol Waru, Sidoarjo',
    destination: 'Gerbang Tol Probolinggo Timur',
    originCoord: { lat: -7.3547, lng: 112.7289 },
    destCoord: { lat: -7.7989, lng: 113.3142 },
    distanceKm: 102,
    durationMin: 85,
    baseTariff: 99000,
    gates: 'Waru → Gempol → Pasuruan → Probolinggo Timur'
  },
  'sby-solo': {
    id: 'sby-solo',
    name: 'Surabaya (Waru) → Solo (Colomadu)',
    origin: 'Gerbang Tol Waru, Sidoarjo',
    destination: 'Gerbang Tol Colomadu, Solo',
    originCoord: { lat: -7.3547, lng: 112.7289 },
    destCoord: { lat: -7.5295, lng: 110.7429 },
    distanceKm: 258,
    durationMin: 195,
    baseTariff: 295500,
    gates: 'Waru → Mojokerto → Kertosono → Ngawi → Solo'
  },
  'sby-smg': {
    id: 'sby-smg',
    name: 'Surabaya (Waru) → Semarang (Kalikangkung)',
    origin: 'Gerbang Tol Waru, Sidoarjo',
    destination: 'Gerbang Tol Kalikangkung, Semarang',
    originCoord: { lat: -7.3547, lng: 112.7289 },
    destCoord: { lat: -6.9964, lng: 110.3125 },
    distanceKm: 345,
    durationMin: 260,
    baseTariff: 407000,
    gates: 'Waru → Ngawi → Solo → Salatiga → Semarang'
  },
  'sby-jkt': {
    id: 'sby-jkt',
    name: 'Surabaya (Waru) → Jakarta (Cikampek Utama)',
    origin: 'Gerbang Tol Waru, Sidoarjo',
    destination: 'Gerbang Tol Cikampek Utama',
    originCoord: { lat: -7.3547, lng: 112.7289 },
    destCoord: { lat: -6.4167, lng: 107.4500 },
    distanceKm: 740,
    durationMin: 540,
    baseTariff: 854000,
    gates: 'Trans Jawa (Waru → Semarang → Cirebon → Cikampek)'
  }
};

const VEHICLE_MULTIPLIER = { 1: 1, 2: 1.5, 3: 1.5, 4: 2, 5: 2 };

let memoryState = {
  card: {
    provider: 'Mandiri e-Money',
    cardNumber: '6032 **** **** 8821',
    balance: 45000,
    pendingBalance: 0,
    safetyBuffer: 25000,
    autoTopUpEnabled: true
  },
  history: []
};

let db = null;
let storageMode = 'memory';
try {
  db = new Firestore({ projectId: PROJECT_ID });
  storageMode = 'firestore';
} catch (err) {
  console.warn('Firestore init fallback ke memory:', err.message);
}

async function getState() {
  if (db) {
    try {
      const doc = await db.collection('tolready_users').doc('demo_user').get();
      if (doc.exists) return doc.data();
      await db.collection('tolready_users').doc('demo_user').set(memoryState);
      return memoryState;
    } catch (e) {
      storageMode = 'memory-fallback';
      return memoryState;
    }
  }
  return memoryState;
}

async function saveState(newState) {
  memoryState = newState;
  if (db) {
    try {
      await db.collection('tolready_users').doc('demo_user').set(newState);
      storageMode = 'firestore';
    } catch (e) {
      storageMode = 'memory-fallback';
    }
  }
}

app.get('/api/config', (req, res) => {
  res.json({
    mapsApiKey: MAPS_API_KEY,
    projectId: PROJECT_ID,
    storageMode,
    routes: Object.values(TOLL_ROUTES)
  });
});

app.get('/api/state', async (req, res) => {
  const state = await getState();
  res.json({ ...state, storageMode });
});

app.post('/api/card', async (req, res) => {
  const state = await getState();
  const { provider, balance, safetyBuffer, autoTopUpEnabled } = req.body;
  state.card = {
    ...state.card,
    provider: provider || state.card.provider,
    balance: Number(balance ?? state.card.balance),
    safetyBuffer: Number(safetyBuffer ?? state.card.safetyBuffer),
    autoTopUpEnabled: Boolean(autoTopUpEnabled ?? state.card.autoTopUpEnabled)
  };
  await saveState(state);
  res.json({ ok: true, state });
});

app.post('/api/plan', async (req, res) => {
  const state = await getState();
  const { routeId, vehicleClass = 1 } = req.body;
  const route = TOLL_ROUTES[routeId] || TOLL_ROUTES['sby-mlg'];
  const mult = VEHICLE_MULTIPLIER[vehicleClass] || 1;
  const estimatedToll = Math.round((route.baseTariff * mult) / 500) * 500;

  const totalNeeded = estimatedToll + state.card.safetyBuffer;
  const totalAvailable = state.card.balance + state.card.pendingBalance;
  const deficit = Math.max(0, totalNeeded - totalAvailable);

  let autoTopUpTriggered = false;
  let topUpAmount = 0;

  if (deficit > 0 && state.card.autoTopUpEnabled) {
    topUpAmount = Math.ceil(deficit / 10000) * 10000;
    state.card.pendingBalance += topUpAmount;
    autoTopUpTriggered = true;

    state.history.unshift({
      id: 'TX-' + Date.now(),
      timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      type: 'AUTO_TOPUP',
      routeName: route.name,
      tollTariff: estimatedToll,
      topUpAmount,
      status: 'PENDING_NFC'
    });
    state.history = state.history.slice(0, 15);
    await saveState(state);
  }

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(route.origin)}&destination=${encodeURIComponent(route.destination)}&travelmode=driving`;

  res.json({
    route,
    vehicleClass,
    estimatedToll,
    totalNeeded,
    deficit,
    autoTopUpTriggered,
    topUpAmount,
    mapsUrl,
    state
  });
});

app.post('/api/confirm-nfc', async (req, res) => {
  const state = await getState();
  const amount = state.card.pendingBalance;
  if (amount > 0) {
    state.card.balance += amount;
    state.card.pendingBalance = 0;
    state.history.unshift({
      id: 'NFC-' + Date.now(),
      timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      type: 'NFC_UPDATE',
      routeName: 'Update Saldo via Tap NFC',
      tollTariff: 0,
      topUpAmount: amount,
      status: 'SUCCESS'
    });
    state.history = state.history.slice(0, 15);
    await saveState(state);
  }
  res.json({ ok: true, updatedAmount: amount, state });
});

app.listen(PORT, () => {
  console.log(`TolReady berjalan di port ${PORT} (Project: ${PROJECT_ID})`);
});
