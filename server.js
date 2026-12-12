const express = require('express');
const path = require('path');
const { Firestore } = require('@google-cloud/firestore');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 8080;
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || 'gdp-event-kz7f6a';
const MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';

// Daftar Kota
const CITIES = {
  jakarta: { id: 'jakarta', name: 'Jakarta / Jabodetabek' },
  cirebon: { id: 'cirebon', name: 'Cirebon' },
  semarang: { id: 'semarang', name: 'Semarang' },
  solo: { id: 'solo', name: 'Solo' },
  ngawi: { id: 'ngawi', name: 'Ngawi / Madiun' },
  mojokerto: { id: 'mojokerto', name: 'Mojokerto' },
  surabaya: { id: 'surabaya', name: 'Surabaya' },
  sidoarjo: { id: 'sidoarjo', name: 'Sidoarjo' },
  pasuruan: { id: 'pasuruan', name: 'Pasuruan' },
  malang: { id: 'malang', name: 'Malang' },
  probolinggo: { id: 'probolinggo', name: 'Probolinggo' }
};

// Daftar Pintu Tol per Kota (Multi-Gerbang untuk tiap kota)
const TOLL_GATES = {
  // Jakarta / Jabodetabek
  jkt_cawang: { id: 'jkt_cawang', cityId: 'jakarta', name: 'GT Cawang (Dalam Kota)', query: 'Gerbang Tol Cawang, Jakarta', coord: { lat: -6.2474, lng: 106.8744 } },
  jkt_bekasi: { id: 'jkt_bekasi', cityId: 'jakarta', name: 'GT Bekasi Barat', query: 'Gerbang Tol Bekasi Barat', coord: { lat: -6.2504, lng: 106.9901 } },
  jkt_cikampek: { id: 'jkt_cikampek', cityId: 'jakarta', name: 'GT Cikampek Utama', query: 'Gerbang Tol Cikampek Utama', coord: { lat: -6.4167, lng: 107.4500 } },

  // Cirebon
  crb_palimanan: { id: 'crb_palimanan', cityId: 'cirebon', name: 'GT Palimanan', query: 'Gerbang Tol Palimanan, Cirebon', coord: { lat: -6.7063, lng: 108.4265 } },
  crb_kanci: { id: 'crb_kanci', cityId: 'cirebon', name: 'GT Kanci', query: 'Gerbang Tol Kanci, Cirebon', coord: { lat: -6.7875, lng: 108.6225 } },

  // Semarang
  smg_kalikangkung: { id: 'smg_kalikangkung', cityId: 'semarang', name: 'GT Kalikangkung (Barat)', query: 'Gerbang Tol Kalikangkung, Semarang', coord: { lat: -6.9964, lng: 110.3125 } },
  smg_gayamsari: { id: 'smg_gayamsari', cityId: 'semarang', name: 'GT Gayamsari (Kota)', query: 'Gerbang Tol Gayamsari, Semarang', coord: { lat: -7.0039, lng: 110.4494 } },
  smg_banyumanik: { id: 'smg_banyumanik', cityId: 'semarang', name: 'GT Banyumanik (Selatan)', query: 'Gerbang Tol Banyumanik, Semarang', coord: { lat: -7.0725, lng: 110.4225 } },

  // Solo
  slo_colomadu: { id: 'slo_colomadu', cityId: 'solo', name: 'GT Colomadu (Barat)', query: 'Gerbang Tol Colomadu, Solo', coord: { lat: -7.5295, lng: 110.7429 } },
  slo_gondangrejo: { id: 'slo_gondangrejo', cityId: 'solo', name: 'GT Gondangrejo (Timur)', query: 'Gerbang Tol Gondangrejo, Karanganyar', coord: { lat: -7.5094, lng: 110.8350 } },

  // Ngawi / Madiun
  ngw_ngawi: { id: 'ngw_ngawi', cityId: 'ngawi', name: 'GT Ngawi', query: 'Gerbang Tol Ngawi', coord: { lat: -7.4368, lng: 111.4460 } },
  ngw_madiun: { id: 'ngw_madiun', cityId: 'ngawi', name: 'GT Madiun', query: 'Gerbang Tol Madiun', coord: { lat: -7.5567, lng: 111.5489 } },

  // Mojokerto
  mjk_barat: { id: 'mjk_barat', cityId: 'mojokerto', name: 'GT Mojokerto Barat', query: 'Gerbang Tol Mojokerto Barat', coord: { lat: -7.4561, lng: 112.4342 } },
  mjk_penompo: { id: 'mjk_penompo', cityId: 'mojokerto', name: 'GT Penompo (Mojokerto Timur)', query: 'Gerbang Tol Penompo, Mojokerto', coord: { lat: -7.4355, lng: 112.4975 } },

  // Surabaya
  sby_dupak: { id: 'sby_dupak', cityId: 'surabaya', name: 'GT Dupak (Utara)', query: 'Gerbang Tol Dupak, Surabaya', coord: { lat: -7.2462, lng: 112.7161 } },
  sby_gunungsari: { id: 'sby_gunungsari', cityId: 'surabaya', name: 'GT Gunung Sari (Barat)', query: 'Gerbang Tol Gunung Sari, Surabaya', coord: { lat: -7.3136, lng: 112.7072 } },
  sby_waru: { id: 'sby_waru', cityId: 'surabaya', name: 'GT Waru (Selatan)', query: 'Gerbang Tol Waru, Sidoarjo', coord: { lat: -7.3547, lng: 112.7289 } },
  sby_tambaksumur: { id: 'sby_tambaksumur', cityId: 'surabaya', name: 'GT Tambak Sumur (Juanda)', query: 'Gerbang Tol Tambak Sumur, Sidoarjo', coord: { lat: -7.3672, lng: 112.7667 } },

  // Sidoarjo
  sda_sidoarjo: { id: 'sda_sidoarjo', cityId: 'sidoarjo', name: 'GT Sidoarjo', query: 'Gerbang Tol Sidoarjo', coord: { lat: -7.4478, lng: 112.7010 } },
  sda_porong: { id: 'sda_porong', cityId: 'sidoarjo', name: 'GT Porong', query: 'Gerbang Tol Porong, Sidoarjo', coord: { lat: -7.5303, lng: 112.6975 } },

  // Pasuruan
  psr_gempol: { id: 'psr_gempol', cityId: 'pasuruan', name: 'GT Gempol (Simpang Malang)', query: 'Gerbang Tol Gempol, Pasuruan', coord: { lat: -7.5542, lng: 112.6953 } },
  psr_bangil: { id: 'psr_bangil', cityId: 'pasuruan', name: 'GT Bangil', query: 'Gerbang Tol Bangil, Pasuruan', coord: { lat: -7.6064, lng: 112.7858 } },
  psr_pasuruan: { id: 'psr_pasuruan', cityId: 'pasuruan', name: 'GT Pasuruan (Sutojayan)', query: 'Gerbang Tol Pasuruan', coord: { lat: -7.6694, lng: 112.9065 } },

  // Malang
  mlg_lawang: { id: 'mlg_lawang', cityId: 'malang', name: 'GT Lawang (Utara)', query: 'Gerbang Tol Lawang, Malang', coord: { lat: -7.8358, lng: 112.6989 } },
  mlg_singosari: { id: 'mlg_singosari', cityId: 'malang', name: 'GT Singosari', query: 'Gerbang Tol Singosari, Malang', coord: { lat: -7.8925, lng: 112.6656 } },
  mlg_pakis: { id: 'mlg_pakis', cityId: 'malang', name: 'GT Pakis (Bandara)', query: 'Gerbang Tol Pakis, Malang', coord: { lat: -7.9592, lng: 112.6844 } },
  mlg_madyopuro: { id: 'mlg_madyopuro', cityId: 'malang', name: 'GT Malang (Madyopuro)', query: 'Gerbang Tol Madyopuro, Malang', coord: { lat: -7.9894, lng: 112.6681 } },

  // Probolinggo
  prb_tongas: { id: 'prb_tongas', cityId: 'probolinggo', name: 'GT Tongas (Barat)', query: 'Gerbang Tol Tongas, Probolinggo', coord: { lat: -7.7436, lng: 113.1128 } },
  prb_barat: { id: 'prb_barat', cityId: 'probolinggo', name: 'GT Probolinggo Barat', query: 'Gerbang Tol Probolinggo Barat', coord: { lat: -7.7819, lng: 113.1786 } },
  prb_timur: { id: 'prb_timur', cityId: 'probolinggo', name: 'GT Probolinggo Timur', query: 'Gerbang Tol Probolinggo Timur', coord: { lat: -7.7989, lng: 113.3142 } }
};

// Koneksi Antar Ruas Tol (Bidirectional Weighted Graph - Tarif Golongan I)
const TOLL_SEGMENTS = [
  // Jakarta - Cikampek
  ['jkt_cawang', 'jkt_bekasi', 15, 20, 7000],
  ['jkt_bekasi', 'jkt_cikampek', 57, 45, 20000],

  // Cikampek - Cirebon
  ['jkt_cikampek', 'crb_palimanan', 116, 85, 119000],
  ['crb_palimanan', 'crb_kanci', 26, 22, 13500],

  // Cirebon - Semarang
  ['crb_kanci', 'smg_kalikangkung', 208, 155, 234500],
  ['smg_kalikangkung', 'smg_gayamsari', 16, 18, 5500],
  ['smg_gayamsari', 'smg_banyumanik', 11, 14, 5500],
  ['smg_kalikangkung', 'smg_banyumanik', 20, 20, 9000],

  // Semarang - Solo
  ['smg_banyumanik', 'slo_colomadu', 73, 55, 92000],
  ['slo_colomadu', 'slo_gondangrejo', 14, 14, 15500],

  // Solo - Ngawi - Madiun
  ['slo_gondangrejo', 'ngw_ngawi', 76, 55, 115500],
  ['ngw_ngawi', 'ngw_madiun', 26, 22, 26000],

  // Madiun - Mojokerto
  ['ngw_madiun', 'mjk_barat', 104, 75, 109000],
  ['mjk_barat', 'mjk_penompo', 9, 10, 10500],

  // Mojokerto - Surabaya (Koneksi langsung ke Barat/Gunung Sari)
  ['mjk_penompo', 'sby_gunungsari', 32, 26, 33500],
  ['sby_dupak', 'sby_gunungsari', 10, 12, 6000],
  ['sby_gunungsari', 'sby_waru', 9, 10, 6000],
  ['sby_waru', 'sby_tambaksumur', 7, 10, 9000],

  // Surabaya - Sidoarjo - Pasuruan (Gempol)
  ['sby_waru', 'sda_sidoarjo', 14, 15, 9000],
  ['sda_sidoarjo', 'sda_porong', 11, 12, 9000],
  ['sda_porong', 'psr_gempol', 7, 8, 6000],

  // Gempol - Malang (Pandaan-Malang)
  ['psr_gempol', 'mlg_lawang', 31, 28, 29000],
  ['mlg_lawang', 'mlg_singosari', 10, 10, 9500],
  ['mlg_singosari', 'mlg_pakis', 9, 10, 8000],
  ['mlg_pakis', 'mlg_madyopuro', 6, 8, 5500],

  // Gempol - Pasuruan - Probolinggo
  ['psr_gempol', 'psr_bangil', 14, 14, 15500],
  ['psr_bangil', 'psr_pasuruan', 20, 18, 24000],
  ['psr_pasuruan', 'prb_tongas', 15, 14, 17500],
  ['prb_tongas', 'prb_barat', 10, 10, 12000],
  ['prb_barat', 'prb_timur', 12, 12, 14500]
];

const ADJ = {};
Object.keys(TOLL_GATES).forEach(k => (ADJ[k] = []));
TOLL_SEGMENTS.forEach(([a, b, km, min, tariff]) => {
  ADJ[a].push({ to: b, km, min, tariff });
  ADJ[b].push({ to: a, km, min, tariff });
});

const VEHICLE_MULTIPLIER = { 1: 1, 2: 1.5, 3: 1.5, 4: 2, 5: 2 };

// Dijkstra: cari rute termurah (tie-break jarak terpendek) antar 2 pintu tol
function findShortestPath(originId, destId) {
  if (!TOLL_GATES[originId] || !TOLL_GATES[destId] || originId === destId) return null;

  const distTariff = {};
  const distKm = {};
  const distMin = {};
  const prev = {};
  const unvisited = new Set(Object.keys(TOLL_GATES));

  for (const id of unvisited) {
    distTariff[id] = Infinity;
    distKm[id] = Infinity;
    distMin[id] = Infinity;
  }
  distTariff[originId] = 0;
  distKm[originId] = 0;
  distMin[originId] = 0;

  while (unvisited.size > 0) {
    let curr = null;
    for (const id of unvisited) {
      if (
        curr === null ||
        distTariff[id] < distTariff[curr] ||
        (distTariff[id] === distTariff[curr] && distKm[id] < distKm[curr])
      ) {
        curr = id;
      }
    }
    if (curr === null || distTariff[curr] === Infinity) break;
    if (curr === destId) break;
    unvisited.delete(curr);

    for (const edge of ADJ[curr] || []) {
      if (!unvisited.has(edge.to)) continue;
      const altTariff = distTariff[curr] + edge.tariff;
      const altKm = distKm[curr] + edge.km;
      if (
        altTariff < distTariff[edge.to] ||
        (altTariff === distTariff[edge.to] && altKm < distKm[edge.to])
      ) {
        distTariff[edge.to] = altTariff;
        distKm[edge.to] = altKm;
        distMin[edge.to] = distMin[curr] + edge.min;
        prev[edge.to] = curr;
      }
    }
  }

  if (distTariff[destId] === Infinity) return null;

  const pathIds = [];
  let node = destId;
  while (node) {
    pathIds.unshift(node);
    node = prev[node];
  }

  return {
    pathIds,
    oneWayKm: distKm[destId],
    oneWayMin: distMin[destId],
    baseTariff: distTariff[destId]
  };
}

// Cari pasangan Pintu Tol TERMURAH antara Kota Asal dan Kota Tujuan
function findCheapestGatePair(originCityId, destCityId) {
  const originGates = Object.values(TOLL_GATES).filter(g => g.cityId === originCityId);
  const destGates = Object.values(TOLL_GATES).filter(g => g.cityId === destCityId);
  if (!originGates.length || !destGates.length) return null;

  let best = null;
  for (const og of originGates) {
    for (const dg of destGates) {
      if (og.id === dg.id) continue;
      const res = findShortestPath(og.id, dg.id);
      if (!res) continue;
      if (
        !best ||
        res.baseTariff < best.baseTariff ||
        (res.baseTariff === best.baseTariff && res.oneWayKm < best.oneWayKm)
      ) {
        best = {
          originGateId: og.id,
          destGateId: dg.id,
          baseTariff: res.baseTariff,
          oneWayKm: res.oneWayKm
        };
      }
    }
  }
  return best;
}

// Hitung detail rute tol lengkap (sekali jalan maupun PP)
function computeTollRoute(originId, destId, vehicleClass = 1, isRoundTrip = false) {
  const origin = TOLL_GATES[originId];
  const dest = TOLL_GATES[destId];
  if (!origin || !dest || originId === destId) return null;

  const sp = findShortestPath(originId, destId);
  if (!sp) return null;

  const mult = VEHICLE_MULTIPLIER[vehicleClass] || 1;
  const oneWayToll = Math.round((sp.baseTariff * mult) / 500) * 500;
  const tripFactor = isRoundTrip ? 2 : 1;

  const distanceKm = sp.oneWayKm * tripFactor;
  const durationMin = sp.oneWayMin * tripFactor;
  const estimatedToll = oneWayToll * tripFactor;

  const originCity = CITIES[origin.cityId]?.name || '';
  const destCity = CITIES[dest.cityId]?.name || '';
  const arrow = isRoundTrip ? '⇄' : '→';
  const ppLabel = isRoundTrip ? ' (PP)' : '';

  const gatesPassed = sp.pathIds
    .map(id => TOLL_GATES[id].name.replace(/^GT /, '').split(' (')[0])
    .join(' → ') + (isRoundTrip ? ' (Pulang Pergi)' : '');

  const mapsUrl = isRoundTrip
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin.query)}&destination=${encodeURIComponent(origin.query)}&waypoints=${encodeURIComponent(dest.query)}&travelmode=driving`
    : `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin.query)}&destination=${encodeURIComponent(dest.query)}&travelmode=driving`;

  // Cek apakah kombinasi ini adalah yang termurah untuk pasangan kota tersebut
  const cheapestPair = findCheapestGatePair(origin.cityId, dest.cityId);
  const cheapestToll = cheapestPair
    ? Math.round((cheapestPair.baseTariff * mult) / 500) * 500 * tripFactor
    : estimatedToll;

  return {
    originId,
    destId,
    originCityId: origin.cityId,
    destCityId: dest.cityId,
    originCityName: originCity,
    destCityName: destCity,
    originGateName: origin.name,
    destGateName: dest.name,
    isRoundTrip: Boolean(isRoundTrip),
    name: `${originCity} (${origin.name}) ${arrow} ${destCity} (${dest.name})${ppLabel}`,
    origin: origin.query,
    destination: dest.query,
    originCoord: origin.coord,
    destCoord: dest.coord,
    distanceKm,
    durationMin,
    oneWayToll,
    estimatedToll,
    vehicleClass,
    gates: gatesPassed,
    mapsUrl,
    isCheapestGatePair: cheapestPair
      ? (cheapestPair.originGateId === originId && cheapestPair.destGateId === destId)
      : true,
    cheapestPair: cheapestPair ? {
      originGateId: cheapestPair.originGateId,
      destGateId: cheapestPair.destGateId,
      originGateName: TOLL_GATES[cheapestPair.originGateId].name,
      destGateName: TOLL_GATES[cheapestPair.destGateId].name,
      estimatedToll: cheapestToll,
      savings: Math.max(0, estimatedToll - cheapestToll)
    } : null
  };
}

function getEffectiveBuffer(card) {
  return card.safetyBufferEnabled ? Math.max(0, Number(card.safetyBuffer || 0)) : 0;
}

function computeExactNeededTopUp(card, estimatedToll) {
  const effectiveBuffer = getEffectiveBuffer(card);
  const totalNeeded = estimatedToll + effectiveBuffer;
  const rawDeficit = Math.max(0, totalNeeded - card.balance);
  const exactTopUp = rawDeficit > 0 ? Math.ceil(rawDeficit / 10000) * 10000 : 0;
  return { effectiveBuffer, totalNeeded, rawDeficit, exactTopUp };
}

let memoryState = {
  card: {
    provider: 'Mandiri e-Money',
    cardNumber: '6032 **** **** 8821',
    balance: 100000,
    pendingBalance: 0,
    safetyBuffer: 25000,
    safetyBufferEnabled: true,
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

function normalizeState(state) {
  if (!state.card) state.card = { ...memoryState.card };
  if (typeof state.card.safetyBufferEnabled === 'undefined') {
    state.card.safetyBufferEnabled = true;
  }
  if (!Array.isArray(state.history)) state.history = [];
  return state;
}

async function getState() {
  if (db) {
    try {
      const doc = await db.collection('tolready_users').doc('demo_user').get();
      if (doc.exists) return normalizeState(doc.data());
      await db.collection('tolready_users').doc('demo_user').set(memoryState);
      return normalizeState(memoryState);
    } catch (e) {
      storageMode = 'memory-fallback';
      return normalizeState(memoryState);
    }
  }
  return normalizeState(memoryState);
}

async function saveState(newState) {
  memoryState = normalizeState(newState);
  if (db) {
    try {
      await db.collection('tolready_users').doc('demo_user').set(memoryState);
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
    cities: Object.values(CITIES),
    gates: Object.values(TOLL_GATES)
  });
});

// Endpoint baru: Cari pintu tol termurah saat user memilih Kota Keberangkatan & Kota Tujuan
app.post('/api/cheapest-gates', (req, res) => {
  const { originCityId, destCityId } = req.body;
  const best = findCheapestGatePair(originCityId, destCityId);
  if (!best) return res.status(400).json({ error: 'Tidak ditemukan rute antar gerbang untuk kota tersebut.' });
  res.json({
    ...best,
    originGateName: TOLL_GATES[best.originGateId].name,
    destGateName: TOLL_GATES[best.destGateId].name
  });
});

app.get('/api/state', async (req, res) => {
  const state = await getState();
  res.json({ ...state, storageMode });
});

app.post('/api/card', async (req, res) => {
  const state = await getState();
  const { provider, balance, safetyBuffer, safetyBufferEnabled, autoTopUpEnabled } = req.body;
  state.card = {
    ...state.card,
    provider: provider || state.card.provider,
    balance: Math.max(0, Number(balance ?? state.card.balance)),
    safetyBuffer: Math.max(0, Number(safetyBuffer ?? state.card.safetyBuffer)),
    safetyBufferEnabled: typeof safetyBufferEnabled === 'boolean' ? safetyBufferEnabled : state.card.safetyBufferEnabled,
    autoTopUpEnabled: typeof autoTopUpEnabled === 'boolean' ? autoTopUpEnabled : state.card.autoTopUpEnabled
  };
  await saveState(state);
  res.json({ ok: true, state });
});

// 1. Endpoint Real-Time Preview — otomatis sinkronisasi Pending Balance dengan rute aktif
app.post('/api/preview', async (req, res) => {
  const state = await getState();
  const { originId, destId, vehicleClass = 1, isRoundTrip = false } = req.body;
  const route = computeTollRoute(originId, destId, Number(vehicleClass), Boolean(isRoundTrip));
  if (!route) {
    return res.status(400).json({ error: 'Pintu masuk dan keluar tol harus berbeda.' });
  }

  const { effectiveBuffer, totalNeeded, rawDeficit, exactTopUp } = computeExactNeededTopUp(state.card, route.estimatedToll);

  if (state.card.pendingBalance > 0 && state.card.pendingBalance !== exactTopUp) {
    state.card.pendingBalance = exactTopUp;
    await saveState(state);
  }

  const totalAvailable = state.card.balance + state.card.pendingBalance;
  const remainingDeficit = Math.max(0, totalNeeded - totalAvailable);
  const recommendedTopUp = remainingDeficit > 0 ? Math.ceil(remainingDeficit / 10000) * 10000 : 0;

  res.json({
    route,
    estimatedToll: route.estimatedToll,
    effectiveBuffer,
    totalNeeded,
    rawDeficit,
    exactTopUp,
    deficit: remainingDeficit,
    recommendedTopUp,
    canDepartNow: state.card.balance >= route.estimatedToll,
    needsNfcTapFirst: state.card.balance < route.estimatedToll && totalAvailable >= route.estimatedToll,
    mapsUrl: route.mapsUrl,
    state
  });
});

// 2. Endpoint Auto Top-Up
app.post('/api/auto-topup', async (req, res) => {
  const state = await getState();
  const { originId, destId, vehicleClass = 1, isRoundTrip = false } = req.body;
  const route = computeTollRoute(originId, destId, Number(vehicleClass), Boolean(isRoundTrip));
  if (!route) return res.status(400).json({ error: 'Rute tidak valid.' });

  const { exactTopUp } = computeExactNeededTopUp(state.card, route.estimatedToll);

  if (exactTopUp > 0) {
    state.card.pendingBalance = exactTopUp;
    state.history.unshift({
      id: 'TX-' + Date.now(),
      timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      type: 'AUTO_TOPUP',
      routeName: `Auto Top-Up (${route.name})`,
      amount: exactTopUp,
      status: 'PENDING_NFC'
    });
    state.history = state.history.slice(0, 20);
    await saveState(state);
  }

  res.json({ ok: true, topUpAmount: exactTopUp, state });
});

// 3. Endpoint Konfirmasi Tap NFC
app.post('/api/confirm-nfc', async (req, res) => {
  const state = await getState();
  const { originId, destId, vehicleClass = 1, isRoundTrip = false } = req.body || {};

  let amountToCredit = state.card.pendingBalance;
  if (originId && destId && originId !== destId) {
    const route = computeTollRoute(originId, destId, Number(vehicleClass), Boolean(isRoundTrip));
    if (route) {
      const { exactTopUp } = computeExactNeededTopUp(state.card, route.estimatedToll);
      if (amountToCredit > 0) amountToCredit = exactTopUp;
    }
  }

  if (amountToCredit > 0) {
    state.card.balance += amountToCredit;
    state.card.pendingBalance = 0;
    state.history.unshift({
      id: 'NFC-' + Date.now(),
      timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      type: 'NFC_UPDATE',
      routeName: 'Update Saldo via Tap NFC',
      amount: amountToCredit,
      status: 'SUCCESS'
    });
    state.history = state.history.slice(0, 20);
    await saveState(state);
  } else {
    state.card.pendingBalance = 0;
    await saveState(state);
  }

  res.json({ ok: true, updatedAmount: amountToCredit, state });
});

// 4. Endpoint Mulai Navigasi — potong saldo aktif
app.post('/api/start-navigation', async (req, res) => {
  const state = await getState();
  const { originId, destId, vehicleClass = 1, isRoundTrip = false } = req.body;
  const route = computeTollRoute(originId, destId, Number(vehicleClass), Boolean(isRoundTrip));
  if (!route) return res.status(400).json({ error: 'Rute tidak valid.' });

  if (state.card.balance < route.estimatedToll) {
    return res.status(400).json({
      ok: false,
      error: state.card.pendingBalance > 0
        ? 'Saldo aktif belum cukup. Klik "Tap NFC Sekarang" untuk memindahkan Pending Balance terlebih dahulu!'
        : 'Saldo aktif tidak cukup untuk membayar tol. Silakan jalankan Auto Top-Up terlebih dahulu!'
    });
  }

  state.card.balance -= route.estimatedToll;
  state.history.unshift({
    id: 'TOLL-' + Date.now(),
    timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
    type: 'TOLL_PAYMENT',
    routeName: `Bayar Tol: ${route.name} (Gol. ${vehicleClass})`,
    amount: route.estimatedToll,
    status: 'PAID'
  });

  const effectiveBuffer = getEffectiveBuffer(state.card);
  let postTripTopUp = 0;
  if (state.card.autoTopUpEnabled && effectiveBuffer > 0 && (state.card.balance + state.card.pendingBalance) < effectiveBuffer) {
    const refillDeficit = effectiveBuffer - (state.card.balance + state.card.pendingBalance);
    postTripTopUp = Math.ceil(refillDeficit / 10000) * 10000;
    state.card.pendingBalance += postTripTopUp;
    state.history.unshift({
      id: 'TX-' + (Date.now() + 1),
      timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      type: 'AUTO_TOPUP',
      routeName: 'Auto Top-Up Batas Lantai (Non-Tol/Parkir)',
      amount: postTripTopUp,
      status: 'PENDING_NFC'
    });
  }

  state.history = state.history.slice(0, 20);
  await saveState(state);

  res.json({
    ok: true,
    deductedAmount: route.estimatedToll,
    postTripTopUp,
    mapsUrl: route.mapsUrl,
    state
  });
});

app.listen(PORT, () => {
  console.log(`TolReady berjalan di port ${PORT} (Project: ${PROJECT_ID})`);
});
