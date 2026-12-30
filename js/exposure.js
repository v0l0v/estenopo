// Exposure & camera/paper storage for Estenopo.
// Formulas:
//   f-number:            N = f / d
//   Optimal pinhole:     d_opt = sqrt(2 * f * lambda * C)  (Lord Rayleigh, C~1.9, lambda in mm)
//                        => d_opt ≈ 0.0366 * sqrt(f_mm)  for lambda=550nm
//   Metered exposure:    t = (N^2 / 2^EV) * (100 / ISO)    seconds (EV at ISO 100)
//   Reciprocity (Schwarzschild): t_c = t^(1/p)  for t >= 1s, else t  (p <= 1)

(function () {
  const CAM_KEY = 'estenopo.cameras.v1';
  const PAPER_KEY = 'estenopo.papers.v1';
  const SETTINGS_KEY = 'estenopo.settings.v1';

  const DEFAULT_PAPERS = [
    {
      id: 'ilford_direct_positive_4x5',
      name: 'Ilford Harman Direct Positive FB (4x5")',
      iso: 3,
      reciprocityP: 0.85,
      size: '4x5 pulgadas',
      notes: 'Papel positivo directo B/N. ISO típico 1-3 (usamos 3). Requiere procesado en revelador de papel. La reciprocidad se degrada en exposiciones largas.'
    },
    {
      id: 'ilford_mgiv_rc',
      name: 'Ilford Multigrade IV RC (papel B/N)',
      iso: 6,
      reciprocityP: 0.72,
      size: '4x5 pulgadas',
      notes: 'Papel RC de uso general. Más rápido que FB, con fallo de reciprocidad notable en exposiciones largas.'
    },
    {
      id: 'ilford_mgiv_fb',
      name: 'Ilford Multigrade FB Classic (papel B/N)',
      iso: 6,
      reciprocityP: 0.70,
      size: '4x5 pulgadas',
      notes: 'Papel baritado (fiber base). Tonalidad rica; reciprocity similar a otros papeles B/N.'
    }
  ];

  const DEFAULT_CAMERAS = [
    {
      id: 'cam_lata_cilindrica',
      name: 'Lata cilíndrica (clásica)',
      focalLengthMm: 45,
      pinholeMm: 0.30,
      format: 'cilindrica',
      notes: 'Lata de conservas. Distancia focal ~ radio/diámetro interior típico.'
    },
    {
      id: 'cam_caja_cuadrada',
      name: 'Caja metálica cuadrada',
      focalLengthMm: 60,
      pinholeMm: 0.35,
      format: 'cuadrada',
      notes: 'Caja de galletas. Formato más plano y clásico.'
    },
    {
      id: 'cam_lata_te_panoramica',
      name: 'Lata de té panorámica',
      focalLengthMm: 35,
      pinholeMm: 0.25,
      format: 'panoramica',
      notes: 'Lata de té amplia. Gran curvatura y ángulo de visión extremo.'
    }
  ];

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function loadList(key, defaults) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return defaults.slice();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      return defaults.slice();
    } catch (_) {
      return defaults.slice();
    }
  }

  function saveList(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch (_) {}
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) { return {}; }
  }
  function saveSettings(s) {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (_) {}
  }

  // --- Math ---
  function fNumber(focalMm, pinholeMm) {
    const f = Number(focalMm);
    const d = Number(pinholeMm);
    if (!isFinite(f) || !isFinite(d) || d <= 0) return null;
    return f / d;
  }

  function optimalPinholeMm(focalMm, lambdaMm = 0.00055, C = 1.9) {
    const f = Number(focalMm);
    if (!isFinite(f) || f <= 0) return null;
    // d = sqrt(2 * f * lambda * C)  (Lord Rayleigh)
    return Math.sqrt(2 * f * lambdaMm * C);
  }

  function meteredExposureSeconds({ f, d, iso, ev }) {
    const N = fNumber(f, d);
    const ISO = Number(iso);
    const EV = Number(ev);
    if (!isFinite(N) || !isFinite(ISO) || ISO <= 0 || !isFinite(EV)) return null;
    // t = (N^2 / 2^EV) * (100 / ISO)
    return (Math.pow(N, 2) / Math.pow(2, EV)) * (100 / ISO);
  }

  function reciprocityCorrect(seconds, p) {
    const t = Number(seconds);
    const pp = Number(p);
    if (!isFinite(t) || t <= 0) return null;
    if (!isFinite(pp) || pp <= 0 || pp > 1) return t;
    if (t < 1) return t; // no correction for sub-second
    return Math.pow(t, 1 / pp);
  }

  function computeExposure({ focalMm, pinholeMm, iso, ev, reciprocityP }) {
    const N = fNumber(focalMm, pinholeMm);
    const dOpt = optimalPinholeMm(focalMm);
    const tMetered = meteredExposureSeconds({ f: focalMm, d: pinholeMm, iso, ev });
    const tCorrected = reciprocityCorrect(tMetered, reciprocityP);
    return {
      fNumber: N,
      optimalPinholeMm: dOpt,
      meteredSeconds: tMetered,
      correctedSeconds: tCorrected
    };
  }

  function formatSeconds(s) {
    if (!isFinite(s) || s === null) return '—';
    if (s < 1) return `${s.toFixed(2)} s`;
    if (s < 59.95) return `${s.toFixed(1)} s`;
    const totalSec = Math.round(s);
    const m = Math.floor(totalSec / 60);
    const rem = totalSec % 60;
    if (m < 60) return `${m} min ${rem} s`;
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return `${h} h ${mm} min`;
  }

  function evLabel(ev) {
    const v = Number(ev);
    if (v >= 16) return '☀️ Sol brillante / reflejos fuertes';
    if (v >= 15) return '☀️ Sol brillante (EV 15)';
    if (v >= 14) return '🌤️ Sol suave / luz de tarde';
    if (v >= 13) return '⛅ Nublado brillante';
    if (v >= 12) return '☁️ Muy nublado / sombra abierta';
    if (v >= 11) return '🌥️ Cielo cubierto / atardecer';
    if (v >= 9) return '🏙️ Sombra profunda / interior luminoso';
    return '🌙 Luz baja / interior';
  }

  // Scene EV presets (used to drive calculation from catalog scenes)
  const SCENE_EV = {
    paris_torre_eiffel: 15,
    madrid_telefonica: 14,
    valencia_mercado_central: 16,
    valencia_cac: 16,
    kioto_templo_oro: 13,
    pekin_ciudad_prohibida: 12,
    nueva_york_manhattan: 14,
    nueva_york_puente_brooklyn: 14,
    londres_piccadilly: 12,
    lisboa_puente_25_abril: 15,
    amsterdam_canales: 13,
    brujas_canales: 12
  };

  // --- CRUD ---
  function getCameras() { return loadList(CAM_KEY, DEFAULT_CAMERAS); }
  function setCameras(list) { saveList(CAM_KEY, list); }
  function addCamera(cam) {
    const list = getCameras();
    const item = Object.assign({ id: uid('cam'), name: 'Mi cámara', focalLengthMm: 45, pinholeMm: 0.3, format: 'cilindrica', notes: '' }, cam);
    list.push(item);
    setCameras(list);
    return item;
  }
  function updateCamera(id, patch) {
    const list = getCameras();
    const idx = list.findIndex(c => c.id === id);
    if (idx === -1) return null;
    list[idx] = Object.assign({}, list[idx], patch, { id });
    setCameras(list);
    return list[idx];
  }
  function deleteCamera(id) {
    const list = getCameras().filter(c => c.id !== id);
    setCameras(list.length ? list : DEFAULT_CAMERAS.slice());
    return getCameras();
  }
  function getCameraById(id) { return getCameras().find(c => c.id === id) || null; }

  function getPapers() { return loadList(PAPER_KEY, DEFAULT_PAPERS); }
  function setPapers(list) { saveList(PAPER_KEY, list); }
  function addPaper(p) {
    const list = getPapers();
    const item = Object.assign({ id: uid('paper'), name: 'Mi papel', iso: 3, reciprocityP: 0.85, size: '4x5"', notes: '' }, p);
    list.push(item);
    setPapers(list);
    return item;
  }
  function updatePaper(id, patch) {
    const list = getPapers();
    const idx = list.findIndex(p => p.id === id);
    if (idx === -1) return null;
    list[idx] = Object.assign({}, list[idx], patch, { id });
    setPapers(list);
    return list[idx];
  }
  function deletePaper(id) {
    const list = getPapers().filter(p => p.id !== id);
    setPapers(list.length ? list : DEFAULT_PAPERS.slice());
    return getPapers();
  }
  function getPaperById(id) { return getPapers().find(p => p.id === id) || null; }

  window.EstenopoExposure = {
    DEFAULT_PAPERS, DEFAULT_CAMERAS,
    fNumber, optimalPinholeMm, meteredExposureSeconds, reciprocityCorrect, computeExposure,
    formatSeconds, evLabel, SCENE_EV,
    getCameras, setCameras, addCamera, updateCamera, deleteCamera, getCameraById,
    getPapers, setPapers, addPaper, updatePaper, deletePaper, getPaperById,
    loadSettings, saveSettings, uid
  };
})();
