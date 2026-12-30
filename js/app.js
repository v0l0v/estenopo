// Estenopo - Controlador principal
// Flujo: exposición (lata) -> revelado (laboratorio) -> positivado (tendedero)

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM ---
  const referencePhoto = document.getElementById('referencePhoto');
  const webcamVideo = document.getElementById('webcamVideo');
  const darkroomCanvas = document.getElementById('darkroomCanvas');
  const finalPrintCanvas = document.getElementById('finalPrintCanvas');

  const navToma = document.getElementById('navToma');
  const navDarkroom = document.getElementById('navDarkroom');
  const navTendedero = document.getElementById('navTendedero');
  const viewToma = document.getElementById('view-toma');
  const viewDarkroom = document.getElementById('view-darkroom');
  const viewTendedero = document.getElementById('view-tendedero');

  const sceneSelect = document.getElementById('sceneSelect');
  const sceneLight = document.getElementById('sceneLight');
  const sceneHint = document.getElementById('sceneHint');
  const sceneLore = document.getElementById('sceneLore');
  const cameraSelect = document.getElementById('cameraSelect');
  const paperSelect = document.getElementById('paperSelect');
  const btnManageCameras = document.getElementById('btnManageCameras');
  const btnManagePapers = document.getElementById('btnManagePapers');
  const cameraEditor = document.getElementById('cameraEditor');
  const paperEditor = document.getElementById('paperEditor');
  const camName = document.getElementById('camName');
  const camFocal = document.getElementById('camFocal');
  const camPinhole = document.getElementById('camPinhole');
  const camFormat = document.getElementById('camFormat');
  const btnSaveCamera = document.getElementById('btnSaveCamera');
  const btnNewCamera = document.getElementById('btnNewCamera');
  const btnDeleteCamera = document.getElementById('btnDeleteCamera');
  const paperName = document.getElementById('paperName');
  const paperIso = document.getElementById('paperIso');
  const paperRec = document.getElementById('paperRec');
  const paperSize = document.getElementById('paperSize');
  const btnSavePaper = document.getElementById('btnSavePaper');
  const btnNewPaper = document.getElementById('btnNewPaper');
  const btnDeletePaper = document.getElementById('btnDeletePaper');
  const specFocal = document.getElementById('specFocal');
  const specPinhole = document.getElementById('specPinhole');
  const specFNumber = document.getElementById('specFNumber');
  const specOptimal = document.getElementById('specOptimal');
  const specIso = document.getElementById('specIso');
  const specRec = document.getElementById('specRec');
  const specSize = document.getElementById('specSize');
  const calcTime = document.getElementById('calcTime');
  const calcTimeDetail = document.getElementById('calcTimeDetail');
  const calcEv = document.getElementById('calcEv');
  const calcLux = document.getElementById('calcLux');
  const calcMetered = document.getElementById('calcMetered');
  const calcCorrected = document.getElementById('calcCorrected');
  const calcNote = document.getElementById('calcNote');
  const meterCalibration = document.getElementById('meterCalibration');
  const evComp = document.getElementById('evComp');
  const evCompValue = document.getElementById('evCompValue');
  const btnFlipCamera = document.getElementById('btnFlipCamera');
  const flipCameraText = document.getElementById('flipCameraText');
  const gafferTape = document.getElementById('gafferTape');
  const shutterCover = document.getElementById('shutterCover');
  const btnShutter = document.getElementById('btnShutter');
  const shutterIcon = document.getElementById('shutterIcon');
  const shutterText = document.getElementById('shutterText');
  const cookTimer = document.getElementById('cookTimer');
  const cookStatus = document.getElementById('cookStatus');
  const cookBar = document.getElementById('cookBar');
  const targetWindowMarker = document.getElementById('targetWindowMarker');
  const riskWarning = document.getElementById('riskWarning');
  const btnGoToDarkroom = document.getElementById('btnGoToDarkroom');
  const exposureLive = document.getElementById('exposureLive');

  const devTimerText = document.getElementById('devTimerText');
  const devStatusPill = document.getElementById('devStatusPill');
  const fogThreatText = document.getElementById('fogThreatText');
  const btnStartDev = document.getElementById('btnStartDev');
  const btnStartStop = document.getElementById('btnStartStop');
  const btnStartFix = document.getElementById('btnStartFix');
  const btnAgitate = document.getElementById('btnAgitate');
  const btnPositivar = document.getElementById('btnPositivar');
  const toneSelect = document.getElementById('toneSelect');
  const trayDev = document.getElementById('trayDev');
  const trayStop = document.getElementById('trayStop');
  const trayFix = document.getElementById('trayFix');
  const paperFrame = document.getElementById('paperFrame');

  const cardCityTitle = document.getElementById('cardCityTitle');
  const cardMetaInfo = document.getElementById('cardMetaInfo');
  const cardStamp = document.getElementById('cardStamp');
  const verdictBadge = document.getElementById('verdictBadge');
  const verdictTitle = document.getElementById('verdictTitle');
  const verdictExposureText = document.getElementById('verdictExposureText');
  const verdictChemicalText = document.getElementById('verdictChemicalText');
  const verdictAdvice = document.getElementById('verdictAdvice');
  const btnDownload = document.getElementById('btnDownload');
  const btnNewShot = document.getElementById('btnNewShot');
  const imageError = document.getElementById('imageError');
  const btnToggleUI = document.getElementById('btnToggleUI');
  const uiModeLabel = document.getElementById('uiModeLabel');
  const pinholeIndicator = document.querySelector('.pinhole-indicator');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  // --- Engines ---
  const pinholeEngine = new PinholeEngine(800, 500);
  const darkroom = new Darkroom(darkroomCanvas);

  // --- State ---
  const Store = window.EstenopoExposure;
  const LightMeter = window.EstenopoLightMeter;
  let currentSceneKey = 'camara_estenopica';

  function isDeviceCameraScene(key) {
    return key === 'webcam' || key === 'camara_estenopica';
  }
  let isWebcam = false;
  let webcamStream = null;
  let webcamFacingMode = 'environment'; // default trasera en móvil
  let exposureInterval = null;
  let exposureRAF = null;
  let webcamLightInterval = null;
  let evCompensation = 0;
  let webcamSmoothedEV = null;          // EV sin compensar, suavizada
  let webcamSmoothedLinearLuma = null;  // luminancia lineal para el negativo
  let webcamLastLuma = null;            // luma sRGB para la etiqueta de luz
  let webcamRec = { idealTime: 12.0, timeTolerance: 3.5 };
  let elapsedExposure = 0;
  let developedNegativeData = null;
  let finalPositiveData = null;
  let photoLoadToken = 0;
  let currentCameraId = null;
  let currentPaperId = null;
  let uiMode = 'classic';
  let webcamInitToken = 0;
  let positivarTimeout = null;

  // --- Utils ---
  function audio() { return window.fotolataAudio; }
  function safePlay(fnName, ...args) {
    const a = audio();
    const fn = a && a[fnName];
    if (typeof fn === 'function') try { return fn.apply(a, args); } catch (_) {}
  }

  function persistSettings() {
    Store.saveSettings({
      ...Store.loadSettings(),
      cameraId: currentCameraId,
      paperId: currentPaperId,
      facingMode: webcamFacingMode,
      evCompensation,
      uiMode
    });
  }

  function isMinimalUI() {
    return uiMode === 'minimal';
  }

  function updateShutterButtonUI() {
    if (pinholeEngine.isExposing) {
      shutterText.textContent = isMinimalUI()
        ? 'Cerrar obturador'
        : 'TAPAR ESTENOPO (CERRAR COCCIÓN)';
    } else {
      shutterText.textContent = isMinimalUI()
        ? 'Abrir obturador'
        : 'DESTAPAR ESTENOPO (COMENZAR COCCIÓN)';
    }
  }

  function applyUiMode(mode) {
    uiMode = mode === 'minimal' ? 'minimal' : 'classic';
    const minimal = isMinimalUI();
    document.body.classList.toggle('ui-minimal', minimal);
    if (btnToggleUI) {
      btnToggleUI.setAttribute('aria-pressed', minimal ? 'true' : 'false');
      btnToggleUI.title = minimal ? 'Cambiar a interfaz clásica' : 'Cambiar a interfaz minimalista';
    }
    if (uiModeLabel) {
      uiModeLabel.textContent = minimal ? 'Vista clásica' : 'Vista minimalista';
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', minimal ? '#0d0d0d' : '#1a1816');
    }
    updateShutterButtonUI();
  }

  function updateNavState() {
    const canDarkroom = elapsedExposure > 0 && !pinholeEngine.isExposing;
    const canTendedero = Boolean(finalPositiveData) && !pinholeEngine.isExposing;
    if (navDarkroom) navDarkroom.disabled = !canDarkroom;
    if (navTendedero) navTendedero.disabled = !canTendedero;
  }

  function showImageError(msg) {
    if (!imageError) return;
    imageError.textContent = msg;
    imageError.classList.toggle('visible', Boolean(msg));
  }

  function setControlsLocked(locked) {
    sceneSelect.disabled = locked;
    if (cameraSelect) cameraSelect.disabled = locked;
    if (paperSelect) paperSelect.disabled = locked;
    if (btnManageCameras) btnManageCameras.disabled = locked;
    if (btnManagePapers) btnManagePapers.disabled = locked;
    if (evComp) evComp.disabled = locked;
    if (btnFlipCamera) btnFlipCamera.disabled = locked;
    [btnSaveCamera, btnNewCamera, btnDeleteCamera, btnSavePaper, btnNewPaper, btnDeletePaper].forEach(btn => {
      if (btn) btn.disabled = locked;
    });
    // El obturador/cinta deben seguir disponibles para poder cerrar la exposición.
    btnShutter.disabled = false;
    gafferTape.style.pointerEvents = 'auto';
    gafferTape.setAttribute('aria-disabled', locked ? 'true' : 'false');
    if (locked) {
      gafferTape.title = 'Puedes cerrar la cinta para terminar la exposición (la escena/cámara quedan bloqueadas)';
    } else {
      refreshCameraUI();
    }
  }

  function getCurrentCamera() {
    return Store.getCameraById(currentCameraId) || Store.getCameras()[0] || null;
  }
  function getCurrentPaper() {
    return Store.getPaperById(currentPaperId) || Store.getPapers()[0] || null;
  }

  function populateCameraSelect() {
    const cams = Store.getCameras();
    if (!cams.find(c => c.id === currentCameraId)) currentCameraId = cams[0]?.id || null;
    cameraSelect.innerHTML = '';
    cams.forEach(cam => {
      const opt = document.createElement('option');
      opt.value = cam.id;
      const N = Store.fNumber(cam.focalLengthMm, cam.pinholeMm);
      opt.textContent = `${cam.name} (f/${N ? N.toFixed(0) : '—'})`;
      cameraSelect.appendChild(opt);
    });
    cameraSelect.value = currentCameraId || '';
  }

  function populatePaperSelect() {
    const papers = Store.getPapers();
    if (!papers.find(p => p.id === currentPaperId)) currentPaperId = papers[0]?.id || null;
    paperSelect.innerHTML = '';
    papers.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.name} (ISO ${p.iso})`;
      paperSelect.appendChild(opt);
    });
    paperSelect.value = currentPaperId || '';
  }

  function refreshCameraUI() {
    const cam = getCurrentCamera();
    if (!cam) return;
    currentCameraId = cam.id;
    const N = Store.fNumber(cam.focalLengthMm, cam.pinholeMm);
    const dOpt = Store.optimalPinholeMm(cam.focalLengthMm);
    specFocal.textContent = `focal ${Number(cam.focalLengthMm).toFixed(0)} mm`;
    specPinhole.textContent = `Ø ${Number(cam.pinholeMm).toFixed(2)} mm`;
    specFNumber.textContent = `f/${N ? N.toFixed(1) : '—'}`;
    specOptimal.textContent = `óptimo Ø ${dOpt ? dOpt.toFixed(2) : '—'} mm`;
    pinholeEngine.setCanType(cam.format || 'cilindrica');
    // keep canSelect-like visual: update tape label hint
    gafferTape.title = `Estenopo Ø ${Number(cam.pinholeMm).toFixed(2)} mm · f/${N ? N.toFixed(0) : '—'} · clic para abrir/cerrar`;
    if (pinholeIndicator) {
      pinholeIndicator.title = `Estenopo Ø ${Number(cam.pinholeMm).toFixed(2)} mm`;
    }
    // sync editor fields when editor is closed (avoid overwriting user input)
    if (cameraEditor.hasAttribute('hidden')) {
      camName.value = cam.name;
      camFocal.value = cam.focalLengthMm;
      camPinhole.value = cam.pinholeMm;
      camFormat.value = cam.format || 'cilindrica';
    }
  }

  function refreshPaperUI() {
    const paper = getCurrentPaper();
    if (!paper) return;
    currentPaperId = paper.id;
    specIso.textContent = `ISO ${paper.iso}`;
    specRec.textContent = `recip. p=${Number(paper.reciprocityP).toFixed(2)}`;
    specSize.textContent = paper.size || '—';
    if (paperEditor.hasAttribute('hidden')) {
      paperName.value = paper.name;
      paperIso.value = paper.iso;
      paperRec.value = paper.reciprocityP;
      paperSize.value = paper.size || '';
    }
  }

  function getSceneEV() {
    if (isWebcam) {
      // EV fotométrica estimada a partir de la luz lineal + calibración del usuario
      return (webcamSmoothedEV != null ? webcamSmoothedEV : LightMeter.EV_REF) + evCompensation;
    }
    return Store.SCENE_EV[currentSceneKey] ?? 14;
  }

  function recalcExposure() {
    const cam = getCurrentCamera();
    const paper = getCurrentPaper();
    if (!cam || !paper) return;
    const ev = getSceneEV();
    const r = Store.computeExposure({
      focalMm: cam.focalLengthMm,
      pinholeMm: cam.pinholeMm,
      iso: paper.iso,
      ev,
      reciprocityP: paper.reciprocityP
    });

    const corrected = r.correctedSeconds;
    const metered = r.meteredSeconds;
    // Playable target: use corrected time, clamped for simulator usability
    let target = isFinite(corrected) ? corrected : 12;
    const capped = Math.max(4, Math.min(target, 120));
    const wasCapped = Math.abs(capped - target) > 0.5;
    target = capped;
    const tolerance = Math.max(1.5, target * 0.25);

    // Update calc display
    const lux = LightMeter.evToApproxLux(ev);
    calcTime.textContent = Store.formatSeconds(corrected);
    calcTimeDetail.textContent = `objetivo simulador: ${target.toFixed(1)} s (±${tolerance.toFixed(1)} s)`;
    calcEv.textContent = `EV ${ev.toFixed(1)} · ${Store.evLabel(ev)}`;
    calcLux.textContent = `≈ ${LightMeter.formatLux(lux)}${webcamLastLuma != null ? ` · luma ${Math.round(webcamLastLuma)}` : ''}`;
    calcMetered.textContent = Store.formatSeconds(metered);
    calcCorrected.textContent = Store.formatSeconds(corrected) + (wasCapped ? ' (sim. limitado a 120 s)' : '');
    calcNote.textContent = `t = (N² / 2^EV) × (100/ISO) con N = f/Ø y reciprocidad p=${Number(paper.reciprocityP).toFixed(2)} del papel ${paper.name}. ${wasCapped ? 'La exposición real supera 120 s; el simulador acorta el objetivo para poder jugar.' : 'Usa este tiempo como guía para tu toma real.'}`;

    // Update scene hint/light to reflect calculation.
    // In webcam mode this is the baseline; updateWebcamExposureRecommendation()
    // will refine it with the live luminance label when a reading is available.
    if (!isWebcam) {
      sceneLight.textContent = `${Store.evLabel(ev)} (EV ${ev.toFixed(0)})`;
      sceneHint.textContent = `Exposición recomendada: ${Store.formatSeconds(corrected)} (f/${r.fNumber ? r.fNumber.toFixed(0) : '—'}, ISO ${paper.iso}).`;
    } else {
      const lumaKnown = webcamLastLuma != null;
      // La etiqueta describe la luz calibrada (EV/lux), no el brillo sRGB
      // normalizado por la autoexposición del dispositivo.
      const lightLabel = ev >= 15 ? '☀️ Sol brillante'
        : ev >= 13.5 ? '🌤️ Luz diurna / sol suave'
        : ev >= 11.5 ? '⛅ Nublado / sombra abierta'
        : ev >= 9 ? '☁️ Interior luminoso / atardecer'
        : '🌙 Luz baja';
      const lumaPart = lumaKnown ? ` · luma ${Math.round(webcamLastLuma)}` : '';
      sceneLight.textContent = `${lightLabel} (EV ${ev.toFixed(1)} ≈ ${LightMeter.formatLux(lux)}${lumaPart})`;
      sceneHint.textContent = isFinite(corrected)
        ? `f/${r.fNumber ? r.fNumber.toFixed(0) : '—'} + papel ISO ${paper.iso} → ${Store.formatSeconds(corrected)}${wasCapped ? ` (simulador: ${target.toFixed(1)} s ±${tolerance.toFixed(1)} s)` : ` (±${tolerance.toFixed(1)} s)`}.`
        : 'Midiendo luz… la exposición se calculará con tu cámara y papel.';
      sceneLore.textContent = currentSceneKey === 'camara_estenopica'
        ? 'Usa la cámara del dispositivo como fotómetro para calcular la exposición real según tu cámara estenopeica y papel seleccionados.'
        : 'Luz medida con la cámara del dispositivo y ajustada a tu cámara estenopeica y papel. Posa inmóvil o muévete para crear estelas fantasma.';
    }

    // Set simulator target
    const rec = { idealTime: target, timeTolerance: tolerance };
    webcamRec = rec; // reuse field as the current target for both modes
    pinholeEngine.setSceneMetadata({ idealTime: target, timeTolerance: tolerance });
    setupTargetMarker(target, tolerance);

    return { ...r, target, tolerance, ev };
  }

  function getCurrentItem() {
    const cam = getCurrentCamera();
    const paper = getCurrentPaper();
    const N = cam ? Store.fNumber(cam.focalLengthMm, cam.pinholeMm) : null;
    const cameraLabel = cam ? `${cam.name} f/${N ? N.toFixed(0) : '—'}` : 'Cámara estenopeica';
    const paperLabel = paper ? `${paper.name}` : 'Papel fotosensible';

    if (isDeviceCameraScene(currentSceneKey)) {
      const isMeterOnly = currentSceneKey === 'camara_estenopica';
      return {
        title: isMeterOnly ? 'Cámara estenopeica (medidor de luz)' : 'Retrato en vivo (webcam)',
        idealTime: webcamRec.idealTime,
        timeTolerance: webcamRec.timeTolerance,
        lightCondition: sceneLight.textContent || '💡 Luz de tu entorno',
        hint: sceneHint.textContent || 'Tiempo estimado según luz medida.',
        lore: isMeterOnly
          ? 'Usa la cámara del dispositivo como fotómetro: la exposición se calcula con tu cámara estenopeica y tu papel seleccionados.'
          : 'Posa inmóvil para quedar nítido, o muévete para crear estelas fantasma.',
        cameraLabel,
        paperLabel
      };
    }
    const scene = FOTOLATERAS_CATALOG[currentSceneKey] || { title: 'Escena', lightCondition: 'Luz ambiente', lore: '' };
    return {
      ...scene,
      idealTime: webcamRec.idealTime,
      timeTolerance: webcamRec.timeTolerance,
      cameraLabel,
      paperLabel
    };
  }

  // --- Scene / camera setup ---
  function updateSceneInfo(sceneKey) {
    currentSceneKey = sceneKey;
    showImageError('');

    if (isDeviceCameraScene(sceneKey)) {
      isWebcam = true;
      meterCalibration.hidden = false;
      referencePhoto.style.display = 'none';
      webcamVideo.style.display = 'block';
      btnFlipCamera.hidden = false;
      sceneLight.textContent = '💡 Luz de tu entorno';
      sceneHint.textContent = 'Midiendo luz… la exposición se calculará con tu cámara y papel.';
      sceneLore.textContent = 'Posa inmóvil para quedar nítido. Si te mueves, aparecerás como un fantasma: así funciona la larga exposición estenopeica.';
      recalcExposure();
      initWebcam();
    } else {
      isWebcam = false;
      meterCalibration.hidden = true;
      stopWebcam();
      pinholeEngine.setReferenceLuminance(null);
      webcamVideo.style.display = 'none';
      webcamVideo.style.transform = '';
      referencePhoto.style.display = 'block';
      btnFlipCamera.hidden = true;

      const item = FOTOLATERAS_CATALOG[sceneKey];
      if (item) {
        referencePhoto.alt = item.title;
        const token = ++photoLoadToken;
        referencePhoto.onload = () => { if (token === photoLoadToken) showImageError(''); };
        referencePhoto.onerror = () => {
          if (token !== photoLoadToken) return;
          showImageError('No se pudo cargar la imagen de referencia. Comprueba assets/photos/.');
        };
        referencePhoto.src = item.image;
        sceneLore.textContent = item.lore;
        // Light/hint/target are driven by exposure calculation
        recalcExposure();
      }
    }
  }

  function setupTargetMarker(ideal, tolerance) {
    const maxScale = Math.max(30, ideal * 2.2);
    const minIdealPct = Math.max(0, ((ideal - tolerance) / maxScale) * 100);
    const maxIdealPct = Math.min(100, ((ideal + tolerance) / maxScale) * 100);
    targetWindowMarker.style.left = `${minIdealPct}%`;
    targetWindowMarker.style.width = `${Math.max(2, maxIdealPct - minIdealPct)}%`;
  }

  function updateWebcamExposureRecommendation() {
    if (!isWebcam) return;
    const reading = LightMeter.measureVideo(webcamVideo, evCompensation);
    if (reading && reading.rawEv != null) {
      webcamLastLuma = reading.luma;
      // Suavizado en dominio logarítmico (EV) para evitar saltos bruscos
      webcamSmoothedEV = webcamSmoothedEV == null
        ? reading.rawEv
        : webcamSmoothedEV * 0.7 + reading.rawEv * 0.3;
      webcamSmoothedLinearLuma = webcamSmoothedLinearLuma == null
        ? reading.linearLuma
        : webcamSmoothedLinearLuma * 0.65 + reading.linearLuma * 0.35;
      pinholeEngine.setReferenceLuminance(webcamSmoothedLinearLuma);
    }
    // recalcExposure() combina la EV medida con f/ de la lata e ISO/p del papel.
    recalcExposure();
  }

  function startWebcamLightMeter() {
    stopWebcamLightMeter();
    webcamSmoothedEV = null;
    webcamSmoothedLinearLuma = null;
    webcamLastLuma = null;
    pinholeEngine.setReferenceLuminance(null);
    // Primer muestreo rápido y luego periódico
    updateWebcamExposureRecommendation();
    webcamLightInterval = setInterval(() => {
      if (!isWebcam || pinholeEngine.isExposing) return;
      updateWebcamExposureRecommendation();
    }, 600);
  }

  function stopWebcamLightMeter() {
    if (webcamLightInterval) { clearInterval(webcamLightInterval); webcamLightInterval = null; }
  }

  async function initWebcam() {
    stopWebcam();
    const token = ++webcamInitToken;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showImageError('Tu navegador no soporta cámara (getUserMedia). Puedes usar el cálculo manual con la EV estimada.');
      // Sin cámara: mantener modo webcam/cálculo con EV de respaldo.
      isWebcam = true;
      referencePhoto.style.display = 'none';
      webcamVideo.style.display = 'none';
      btnFlipCamera.hidden = true;
      webcamSmoothedEV = null;
      webcamSmoothedLinearLuma = null;
      webcamLastLuma = null;
      pinholeEngine.setReferenceLuminance(null);
      recalcExposure();
      return;
    }
    try {
      const constraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: { ideal: webcamFacingMode }
        },
        audio: false
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (token !== webcamInitToken) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      webcamStream = stream;
      webcamVideo.srcObject = webcamStream;
      await webcamVideo.play().catch(() => {});
      if (token !== webcamInitToken) return;
      // Mirror only for front camera
      webcamVideo.style.transform = webcamFacingMode === 'user' ? 'scaleX(-1)' : 'none';
      referencePhoto.style.transform = '';
      showImageError('');
      startWebcamLightMeter();
      updateFlipButtonLabel();
      updateFlipVisibility();
    } catch (err) {
      if (token !== webcamInitToken) return;
      // Fallback: try without facingMode constraint
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (token !== webcamInitToken) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        webcamStream = stream;
        webcamVideo.srcObject = webcamStream;
        await webcamVideo.play().catch(() => {});
        if (token !== webcamInitToken) return;
        webcamVideo.style.transform = 'scaleX(-1)';
        showImageError('No se pudo seleccionar la cámara solicitada; se usó la cámara disponible.');
        startWebcamLightMeter();
        updateFlipButtonLabel();
        updateFlipVisibility();
      } catch (err2) {
        if (token !== webcamInitToken) return;
        showImageError('No se pudo acceder a la cámara. Se usará una EV de respaldo; ajusta la exposición según tu luz real.');
        isWebcam = true;
        referencePhoto.style.display = 'none';
        webcamVideo.style.display = 'none';
        btnFlipCamera.hidden = true;
        webcamSmoothedEV = null;
        webcamSmoothedLinearLuma = null;
        webcamLastLuma = null;
        pinholeEngine.setReferenceLuminance(null);
        recalcExposure();
      }
    }
  }

  async function updateFlipVisibility() {
    if (!isWebcam) { btnFlipCamera.hidden = true; return; }
    if (!navigator.mediaDevices?.enumerateDevices) { btnFlipCamera.hidden = false; return; }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter(d => d.kind === 'videoinput');
      // Show if multiple cameras, or on mobile-like environments where facingMode may work
      const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      btnFlipCamera.hidden = !(cams.length > 1 || isMobile);
    } catch (_) {
      btnFlipCamera.hidden = false;
    }
  }

  function updateFlipButtonLabel() {
    if (!flipCameraText) return;
    flipCameraText.textContent = webcamFacingMode === 'user' ? 'Usar cámara trasera' : 'Usar cámara frontal';
  }

  async function flipCamera() {
    if (!isWebcam) return;
    webcamFacingMode = webcamFacingMode === 'user' ? 'environment' : 'user';
    updateFlipButtonLabel();
    persistSettings();
    // Re-init webcam with new facing mode
    await initWebcam();
  }

  function stopWebcam() {
    webcamInitToken++;
    stopWebcamLightMeter();
    if (webcamStream) {
      webcamStream.getTracks().forEach(t => t.stop());
      webcamStream = null;
    }
    webcamVideo.srcObject = null;
  }

  // --- Navigation ---
  function setActiveStep(step) {
    [viewToma, viewDarkroom, viewTendedero].forEach(v => v.classList.remove('active'));
    [navToma, navDarkroom, navTendedero].forEach(n => { n.classList.remove('active', 'darkroom-active'); });

    if (step === 'toma') {
      viewToma.classList.add('active');
      navToma.classList.add('active');
      document.body.classList.remove('darkroom-mode');
      safePlay('stopDarkroomAmbient');
    } else if (step === 'darkroom') {
      viewDarkroom.classList.add('active');
      navDarkroom.classList.add('active', 'darkroom-active');
      document.body.classList.add('darkroom-mode');
      safePlay('startDarkroomAmbient');
    } else {
      viewTendedero.classList.add('active');
      navTendedero.classList.add('active');
      document.body.classList.remove('darkroom-mode');
      safePlay('stopDarkroomAmbient');
      safePlay('playPinSnap');
      renderFinalPrint();
      generateDiagnosis();
    }
  }

  navToma.addEventListener('click', () => setActiveStep('toma'));
  navDarkroom.addEventListener('click', () => {
    if (elapsedExposure > 0 && !pinholeEngine.isExposing) enterDarkroom();
  });
  navTendedero.addEventListener('click', () => {
    if (finalPositiveData && !pinholeEngine.isExposing) setActiveStep('tendedero');
  });

  // --- Exposure ---
  function updateExposureUI() {
    const item = getCurrentItem();
    const ideal = item.idealTime || 12;
    const tol = item.timeTolerance || 3.5;
    const maxScale = Math.max(30, ideal * 2.2);
    const pct = Math.min(100, (elapsedExposure / maxScale) * 100);
    cookBar.style.width = `${pct}%`;
    cookTimer.textContent = `${elapsedExposure.toFixed(1)}s`;

    if (elapsedExposure <= 0) {
      cookStatus.textContent = 'Sin exponer (Fría)';
      cookStatus.style.color = '';
      riskWarning.textContent = '⚠️ Si destapas muy poco quedará subexpuesta; si te pasas, quemarás la emulsión.';
      return;
    }

    if (elapsedExposure < (ideal - tol)) {
      cookStatus.textContent = 'Subexpuesta (Poco hecha)';
      cookStatus.style.color = '#7fb069';
      riskWarning.textContent = '⏳ Aún le falta luz: el negativo quedará débil.';
    } else if (elapsedExposure <= (ideal + tol)) {
      cookStatus.textContent = '¡PUNTO ÓPTIMO (AL DENTE)!';
      cookStatus.style.color = '#e9c46a';
      riskWarning.textContent = '✨ ¡Zona dorada! Tapa el estenopo para congelar la luz perfecta.';
    } else if (elapsedExposure <= ideal * 1.8) {
      cookStatus.textContent = 'Sobreexpuesta (Muy cocida)';
      cookStatus.style.color = '#f4a261';
      riskWarning.textContent = '⚠️ ¡Peligro! La luz está quemando las altas luces.';
    } else {
      cookStatus.textContent = '¡CALCINADA POR EL SOL!';
      cookStatus.style.color = '#e76f51';
      riskWarning.textContent = '🔥 Papel quemado: la emulsión quedará negra como el carbón.';
    }
  }

  function stopExposureTimers() {
    if (exposureInterval) { clearInterval(exposureInterval); exposureInterval = null; }
    if (exposureRAF) { cancelAnimationFrame(exposureRAF); exposureRAF = null; }
  }

  function startAccumulationLoop() {
    if (!isWebcam) return;
    const step = () => {
      if (!pinholeEngine.isExposing) return;
      // Espejo solo en cámara frontal (selfie) para coincidir con la vista previa.
      pinholeEngine.captureFrame(webcamVideo, { mirror: webcamFacingMode === 'user' });
      exposureRAF = requestAnimationFrame(step);
    };
    exposureRAF = requestAnimationFrame(step);
  }

  function toggleShutter() {
    safePlay('init'); safePlay('resume');
    if (!pinholeEngine.isExposing) {
      // Abrir: limpiar cualquier revelado/positivo previo antes de una nueva toma
      if (positivarTimeout) { clearTimeout(positivarTimeout); positivarTimeout = null; }
      stopWebcamLightMeter(); // congelar objetivo de luz durante la exposición
      developedNegativeData = null;
      finalPositiveData = null;
      darkroom.reset();
      resetDarkroomUI();
      elapsedExposure = 0;
      pinholeEngine.startExposure();
      shutterCover.classList.add('open');
      btnShutter.classList.add('active');
      btnShutter.setAttribute('aria-pressed', 'true');
      shutterIcon.textContent = '🔒';
      updateShutterButtonUI();
      if (exposureLive) exposureLive.textContent = 'Exposición en curso';
      setControlsLocked(true);
      btnGoToDarkroom.disabled = true;
      updateNavState();
      updateExposureUI();
      safePlay('playTapePeel');

      startAccumulationLoop();

      let lastTick = 0;
      exposureInterval = setInterval(() => {
        elapsedExposure = (performance.now() - pinholeEngine.exposureStartTime) / 1000;
        updateExposureUI();
        // tick sonoro cada segundo
        const whole = Math.floor(elapsedExposure);
        if (whole !== lastTick) {
          lastTick = whole;
          const item = getCurrentItem();
          const ideal = item.idealTime || 12;
          safePlay('playCookTick', 0.9 + (elapsedExposure / ideal) * 0.2);
        }
      }, 100);
    } else {
      // Cerrar
      stopExposureTimers();
      elapsedExposure = pinholeEngine.stopExposure();
      updateExposureUI();
      shutterCover.classList.remove('open');
      btnShutter.classList.remove('active');
      btnShutter.setAttribute('aria-pressed', 'false');
      shutterIcon.textContent = '🔓';
      updateShutterButtonUI();
      if (exposureLive) exposureLive.textContent = `Exposición finalizada: ${elapsedExposure.toFixed(1)} segundos`;
      setControlsLocked(false);
      safePlay('playTapeStick');
      btnGoToDarkroom.disabled = elapsedExposure <= 0;
      updateNavState();
      if (isWebcam) startWebcamLightMeter(); // reanudar medición para una nueva toma
    }
  }

  btnShutter.addEventListener('click', toggleShutter);
  gafferTape.addEventListener('click', toggleShutter);
  gafferTape.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      toggleShutter();
    }
  });

  // Teclado: Espacio alterna obturador cuando la vista de toma está activa
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.code !== 'Space') return;
    const active = document.activeElement;
    const tag = (active && active.tagName) || '';
    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag)) return;
    if (active && active.getAttribute && active.getAttribute('role') === 'button') return;
    if (!viewToma.classList.contains('active')) return;
    e.preventDefault();
    toggleShutter();
  });

  // --- Ir al laboratorio ---
  function enterDarkroom() {
    if (pinholeEngine.isExposing) toggleShutter();
    if (elapsedExposure <= 0) return;

    if (!developedNegativeData) {
      // Para modo foto (sin acumulación), la fuente es la imagen.
      // Para webcam, usamos la acumulación real capturada.
      const sourceEl = isWebcam ? webcamVideo : referencePhoto;
      if (!isWebcam && !pinholeEngine._sourceReady(referencePhoto)) {
        showImageError('La imagen aún no ha cargado. Espera un momento e inténtalo de nuevo.');
        return;
      }
      developedNegativeData = pinholeEngine.generateNegativeFromSource(sourceEl);
      darkroom.loadNegative(developedNegativeData);
      resetDarkroomUI();
    }

    setActiveStep('darkroom');
    updateNavState();
  }

  btnGoToDarkroom.addEventListener('click', enterDarkroom);

  // --- Darkroom UI ---
  function resetDarkroomUI() {
    devTimerText.textContent = '00.0s';
    devStatusPill.textContent = 'En espera';
    devStatusPill.style.color = '#a89f91';
    fogThreatText.textContent = '0% (Seguro)';
    fogThreatText.style.color = '#588157';

    btnStartDev.disabled = false;
    btnStartStop.disabled = true;
    btnStartFix.disabled = true;
    btnAgitate.disabled = true;
    btnPositivar.disabled = true;
    btnPositivar.style.background = '';
    btnPositivar.style.color = '';
    trayDev.className = 'chemical-tray active-step';
    trayStop.className = 'chemical-tray';
    trayFix.className = 'chemical-tray';
  }

  darkroom.onStateChange = (stage) => {
    if (btnAgitate) btnAgitate.disabled = stage !== 'developing';
  };

  darkroom.onTick = (devSec, effSec, fogAmount) => {
    devTimerText.textContent = `${effSec.toFixed(1)}s`;
    if (effSec < 7.0) {
      devStatusPill.textContent = 'Reacción inicial (Sub-revelado)';
      devStatusPill.style.color = '#7fb069';
    } else if (effSec <= 14.5 && fogAmount === 0) {
      devStatusPill.textContent = 'Densidad máxima (D-Max ideal)';
      devStatusPill.style.color = '#e9c46a';
    } else if (effSec <= 17.0) {
      devStatusPill.textContent = '⚠️ Alerta: peligro inminente';
      devStatusPill.style.color = '#f4a261';
    } else {
      devStatusPill.textContent = '💀 ¡VELO QUÍMICO ACTIVO!';
      devStatusPill.style.color = '#e63946';
    }
    const fogPct = Math.round(fogAmount * 100);
    fogThreatText.textContent = `${fogPct}% ${fogPct > 0 ? '(Oxidando plata)' : '(Seguro)'}`;
    fogThreatText.style.color = fogPct === 0 ? '#588157' : (fogPct < 40 ? '#f4a261' : '#e63946');
  };

  btnStartDev.addEventListener('click', () => {
    if (darkroom.stage !== 'ready') return;
    btnStartDev.disabled = true;
    btnStartStop.disabled = false;
    btnAgitate.disabled = false;
    trayDev.classList.add('active-step');
    trayStop.classList.add('active-step');
    darkroom.startDeveloping();
  });

  btnAgitate.addEventListener('click', () => {
    if (darkroom.stage === 'developing') darkroom.agitate();
  });
  paperFrame.addEventListener('click', () => { if (darkroom.stage === 'developing') darkroom.agitate(); });
  paperFrame.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (darkroom.stage === 'developing') darkroom.agitate();
    }
  });

  btnStartStop.addEventListener('click', () => {
    if (darkroom.stage !== 'developing') return;
    btnStartStop.disabled = true;
    btnAgitate.disabled = true;
    darkroom.applyStopBath(() => {
      trayDev.className = 'chemical-tray completed';
      trayStop.className = 'chemical-tray completed';
      trayFix.className = 'chemical-tray active-step';
      btnStartFix.disabled = false;
    });
  });

  btnStartFix.addEventListener('click', () => {
    if (darkroom.stage !== 'stopped') return;
    btnStartFix.disabled = true;
    darkroom.applyFixer(() => {
      trayFix.className = 'chemical-tray completed';
      btnPositivar.disabled = false;
    });
  });

  btnPositivar.addEventListener('click', () => {
    if (!(darkroom.stage === 'fixed' || darkroom.stage === 'positive')) return;
    darkroom.createPositive(pinholeEngine, toneSelect.value);
    finalPositiveData = darkroom.currentData;
    updateNavState();
    if (positivarTimeout) clearTimeout(positivarTimeout);
    positivarTimeout = setTimeout(() => {
      positivarTimeout = null;
      setActiveStep('tendedero');
    }, 500);
  });

  toneSelect.addEventListener('change', () => {
    if (darkroom.stage === 'positive') {
      darkroom.createPositive(pinholeEngine, toneSelect.value);
      finalPositiveData = darkroom.currentData;
      renderFinalPrint();
    }
  });

  // --- Tendedero / diagnóstico ---
  function renderFinalPrint() {
    if (!finalPositiveData) return;
    finalPrintCanvas.width = finalPositiveData.width;
    finalPrintCanvas.height = finalPositiveData.height;
    const ctx = finalPrintCanvas.getContext('2d');
    ctx.putImageData(finalPositiveData, 0, 0);

    const item = getCurrentItem();
    const cam = getCurrentCamera();
    const paper = getCurrentPaper();
    const N = cam ? Store.fNumber(cam.focalLengthMm, cam.pinholeMm) : null;
    const camLabel = cam ? `${cam.name} · f=${cam.focalLengthMm}mm Ø${cam.pinholeMm}mm (f/${N ? N.toFixed(0) : '—'})` : 'Cámara estenopeica';
    const paperLabel = paper ? `${paper.name} ISO ${paper.iso}` : 'Papel';
    cardCityTitle.textContent = item.title || 'Retrato en Vivo';
    cardMetaInfo.textContent = `${elapsedExposure.toFixed(1)}s · ${camLabel} · ${paperLabel}`;
  }

  function generateDiagnosis() {
    const item = getCurrentItem();
    const ideal = item.idealTime || 12.0;
    const tol = item.timeTolerance || 3.5;
    const actual = elapsedExposure;
    const diffPct = Math.round(((actual - ideal) / ideal) * 100);
    const effDev = darkroom.effectiveDevSeconds;
    const fog = darkroom.chemicalFog;

    let expStatus = 'perfect';
    if (actual < ideal - tol) expStatus = actual < (ideal * 0.45) ? 'severe_under' : 'under';
    else if (actual > ideal + tol) expStatus = actual > (ideal * 1.8) ? 'severe_over' : 'over';

    if (expStatus === 'perfect') {
      verdictExposureText.textContent = `🎯 Luz clavada: ${actual.toFixed(1)}s (${diffPct >= 0 ? '+' : ''}${diffPct}% vs ${ideal.toFixed(1)}s objetivo). Rango tonal completo.`;
      verdictExposureText.style.color = '#7fb069';
    } else if (expStatus === 'under') {
      verdictExposureText.textContent = `⏳ Subexpuesta: ${actual.toFixed(1)}s (${diffPct}% vs ${ideal.toFixed(1)}s). Faltó tiempo al sol.`;
      verdictExposureText.style.color = '#e9c46a';
    } else if (expStatus === 'severe_under') {
      verdictExposureText.textContent = `❄️ Cruda (subexposición severa): ${actual.toFixed(1)}s. La luz apenas rozó la emulsión.`;
      verdictExposureText.style.color = '#e76f51';
    } else if (expStatus === 'over') {
      verdictExposureText.textContent = `🔥 Sobreexpuesta: ${actual.toFixed(1)}s (+${diffPct}%). El sol quemó las altas luces.`;
      verdictExposureText.style.color = '#f4a261';
    } else {
      verdictExposureText.textContent = `💥 Calcinada: ${actual.toFixed(1)}s (+${diffPct}%). Emulsión quemada y solarizada.`;
      verdictExposureText.style.color = '#e76f51';
    }

    let chemStatus = 'perfect';
    if (effDev < 7.0) chemStatus = 'under_dev';
    else if (fog > 0.35) chemStatus = 'ruined_fog';
    else if (fog > 0) chemStatus = 'mild_fog';

    if (chemStatus === 'perfect') {
      verdictChemicalText.textContent = `✨ Revelado impecable (${effDev.toFixed(1)}s efectivo). Paro a tiempo.`;
      verdictChemicalText.style.color = '#7fb069';
    } else if (chemStatus === 'under_dev') {
      verdictChemicalText.textContent = `🥛 Sub-revelado (${effDev.toFixed(1)}s): el paro llegó demasiado pronto.`;
      verdictChemicalText.style.color = '#e9c46a';
    } else if (chemStatus === 'mild_fog') {
      verdictChemicalText.textContent = `🌫️ Velo químico incipiente (${Math.round(fog * 100)}%): te demoraste en el revelador.`;
      verdictChemicalText.style.color = '#f4a261';
    } else {
      verdictChemicalText.textContent = `💀 Velo químico destructivo (${Math.round(fog * 100)}%): la plata se oxidó.`;
      verdictChemicalText.style.color = '#e76f51';
    }

    if (expStatus === 'perfect' && chemStatus === 'perfect') {
      verdictBadge.textContent = '🏆 OBRA MAESTRA ESTENOPEICA';
      verdictBadge.style.color = '#7fb069';
      verdictTitle.textContent = '¡Has capturado la esencia del tiempo lento!';
      verdictAdvice.textContent = '«Una toma digna de colgar en la cuerda: luz, paciencia y química en equilibrio.»';
      cardStamp.textContent = 'ESTENOPO · EXCELENCIA';
      cardStamp.style.borderColor = '#2a9d8f';
      cardStamp.style.color = '#2a9d8f';
    } else if (chemStatus === 'ruined_fog') {
      verdictBadge.textContent = '💀 COPIA ARRUINADA EN LABORATORIO';
      verdictBadge.style.color = '#e76f51';
      verdictTitle.textContent = 'La química devoró tu fotografía';
      verdictAdvice.textContent = '«En el cuarto oscuro, el tiempo no perdona. Aplica el baño de paro antes de los 15 segundos.»';
      cardStamp.textContent = 'VELADA · QUÍMICA';
      cardStamp.style.borderColor = '#e63946';
      cardStamp.style.color = '#e63946';
    } else if (expStatus === 'severe_over' || expStatus === 'severe_under') {
      verdictBadge.textContent = '⚠️ EXPOSICIÓN FALLIDA';
      verdictBadge.style.color = '#e76f51';
      verdictTitle.textContent = expStatus === 'severe_over' ? 'El fuego del sol calcinó la lata' : 'La hojalata se quedó con hambre de luz';
      verdictAdvice.textContent = '«Calcular la luz a ojo es un arte. Ajusta el tiempo según la escena y vuelve a intentarlo.»';
      cardStamp.textContent = 'DISPARO · IRREGULAR';
      cardStamp.style.borderColor = '#9c2e2e';
      cardStamp.style.color = '#9c2e2e';
    } else {
      verdictBadge.textContent = '📷 BUENA COCCIÓN CON CARÁCTER';
      verdictBadge.style.color = '#e9c46a';
      verdictTitle.textContent = 'Fotografía con pátina artesanal';
      verdictAdvice.textContent = '«Las imperfecciones son la firma viva de la fotografía estenopeica.»';
      cardStamp.textContent = 'ESTENOPO · ENLATADA';
      cardStamp.style.borderColor = '#9c2e2e';
      cardStamp.style.color = '#9c2e2e';
    }
  }

  // --- Descargar ---
  btnDownload.addEventListener('click', () => {
    if (!finalPositiveData) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 1000;
    exportCanvas.height = 740;
    const ctx = exportCanvas.getContext('2d');

    ctx.fillStyle = '#f7f4ee';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.fillStyle = 'rgba(0,0,0,0.015)';
    for (let i = 0; i < 4000; i++) ctx.fillRect(Math.random() * exportCanvas.width, Math.random() * exportCanvas.height, 2, 2);

    const photoX = 100, photoY = 70, photoW = 800, photoH = 500;
    ctx.strokeStyle = '#1a1816';
    ctx.lineWidth = 2;
    ctx.strokeRect(photoX - 1, photoY - 1, photoW + 2, photoH + 2);
    ctx.drawImage(finalPrintCanvas, photoX, photoY, photoW, photoH);

    ctx.fillStyle = '#222';
    ctx.font = 'bold 22px "Playfair Display", Georgia, serif';
    ctx.fillText(cardCityTitle.textContent, photoX, photoY + photoH + 46, 600);

    ctx.fillStyle = '#666';
    ctx.font = '14px "JetBrains Mono", monospace';
    const dateStr = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
    ctx.fillText(`${cardMetaInfo.textContent} · ${dateStr}`, photoX, photoY + photoH + 72, 600);

    const stampLabel = cardStamp.textContent || 'ESTENOPO';
    ctx.save();
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    const stampWidth = Math.max(150, Math.ceil(ctx.measureText(stampLabel).width) + 32);
    ctx.translate(photoX + photoW - stampWidth - 8, photoY + photoH + 28);
    ctx.rotate(-0.07);
    ctx.strokeStyle = cardStamp.style.borderColor || '#9c2e2e';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, stampWidth, 38);
    ctx.fillStyle = cardStamp.style.color || '#9c2e2e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stampLabel, stampWidth / 2, 19);
    ctx.restore();

    const link = document.createElement('a');
    const safeTitle = (cardCityTitle.textContent || 'foto').replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]/g, '_').toLowerCase();
    link.download = `estenopo_${safeTitle}_${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  });

  // --- Reset completo ---
  function resetSession(nextSceneKey = currentSceneKey) {
    stopExposureTimers();
    if (positivarTimeout) { clearTimeout(positivarTimeout); positivarTimeout = null; }
    if (pinholeEngine.isExposing) pinholeEngine.stopExposure();
    pinholeEngine.reset();
    darkroom.reset();

    currentSceneKey = nextSceneKey;
    if (sceneSelect) sceneSelect.value = currentSceneKey;
    elapsedExposure = 0;
    developedNegativeData = null;
    finalPositiveData = null;

    // UI exposición
    cookTimer.textContent = '00.0s';
    cookBar.style.width = '0%';
    cookStatus.textContent = 'Sin exponer (Fría)';
    cookStatus.style.color = '';
    riskWarning.textContent = '⚠️ Si destapas muy poco quedará subexpuesta; si te pasas, quemarás la emulsión.';
    shutterCover.classList.remove('open');
    btnShutter.classList.remove('active');
    btnShutter.setAttribute('aria-pressed', 'false');
    shutterIcon.textContent = '🔓';
    updateShutterButtonUI();
    btnGoToDarkroom.disabled = true;
    if (exposureLive) exposureLive.textContent = 'Listo para exponer';
    setControlsLocked(false);
    updateNavState();

    resetDarkroomUI();
    darkroom.clearCanvas();
    finalPrintCanvas.getContext('2d').clearRect(0, 0, finalPrintCanvas.width, finalPrintCanvas.height);

    // refrescar metadatos de escena una sola vez
    updateSceneInfo(currentSceneKey);
    setActiveStep('toma');
  }

  btnNewShot.addEventListener('click', () => resetSession(currentSceneKey));

  // --- Controles de escena ---
  sceneSelect.addEventListener('change', (e) => {
    if (pinholeEngine.isExposing) { e.target.value = currentSceneKey; return; }
    // cambiar escena implica nueva sesión limpia
    resetSession(e.target.value);
  });

  // --- Cámara / papel ---
  cameraSelect.addEventListener('change', (e) => {
    if (pinholeEngine.isExposing) { e.target.value = currentCameraId; return; }
    currentCameraId = e.target.value;
    persistSettings();
    refreshCameraUI();
    syncCameraEditorFields();
    recalcExposure();
    if (isWebcam) updateWebcamExposureRecommendation();
    safePlay('playCanResonance', 380, 0.25, 0.15);
  });

  paperSelect.addEventListener('change', (e) => {
    if (pinholeEngine.isExposing) { e.target.value = currentPaperId; return; }
    currentPaperId = e.target.value;
    persistSettings();
    refreshPaperUI();
    syncPaperEditorFields();
    recalcExposure();
    if (isWebcam) updateWebcamExposureRecommendation();
  });

  function toggleEditor(btn, panel) {
    const open = panel.hasAttribute('hidden');
    if (open) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open ? 'Cerrar' : 'Gestionar';
  }
  function syncCameraEditorFields() {
    const cam = getCurrentCamera();
    if (!cam) return;
    camName.value = cam.name;
    camFocal.value = cam.focalLengthMm;
    camPinhole.value = cam.pinholeMm;
    camFormat.value = cam.format || 'cilindrica';
  }
  function syncPaperEditorFields() {
    const paper = getCurrentPaper();
    if (!paper) return;
    paperName.value = paper.name;
    paperIso.value = paper.iso;
    paperRec.value = paper.reciprocityP;
    paperSize.value = paper.size || '';
  }
  btnManageCameras.addEventListener('click', () => {
    const wasHidden = cameraEditor.hasAttribute('hidden');
    toggleEditor(btnManageCameras, cameraEditor);
    if (wasHidden) syncCameraEditorFields();
  });
  btnManagePapers.addEventListener('click', () => {
    const wasHidden = paperEditor.hasAttribute('hidden');
    toggleEditor(btnManagePapers, paperEditor);
    if (wasHidden) syncPaperEditorFields();
  });

  btnSaveCamera.addEventListener('click', () => {
    const name = (camName.value || '').trim() || 'Mi cámara';
    const focalLengthMm = parseFloat(camFocal.value);
    const pinholeMm = parseFloat(camPinhole.value);
    const format = camFormat.value || 'cilindrica';
    if (!isFinite(focalLengthMm) || focalLengthMm <= 0 || !isFinite(pinholeMm) || pinholeMm <= 0) {
      showImageError('Revisa la distancia focal y el diámetro del estenopo (deben ser números > 0).');
      return;
    }
    showImageError('');
    const existing = Store.getCameraById(currentCameraId);
    if (existing) {
      Store.updateCamera(currentCameraId, { name, focalLengthMm, pinholeMm, format });
    } else {
      const created = Store.addCamera({ name, focalLengthMm, pinholeMm, format });
      currentCameraId = created.id;
    }
    populateCameraSelect();
    cameraSelect.value = currentCameraId;
    refreshCameraUI();
    syncCameraEditorFields();
    recalcExposure();
    persistSettings();
  });

  btnNewCamera.addEventListener('click', () => {
    const created = Store.addCamera({
      name: 'Mi cámara nueva',
      focalLengthMm: parseFloat(camFocal.value) || 45,
      pinholeMm: parseFloat(camPinhole.value) || 0.30,
      format: camFormat.value || 'cilindrica'
    });
    currentCameraId = created.id;
    populateCameraSelect();
    cameraSelect.value = currentCameraId;
    refreshCameraUI();
    syncCameraEditorFields();
    recalcExposure();
    persistSettings();
  });

  btnDeleteCamera.addEventListener('click', () => {
    const cams = Store.getCameras();
    if (cams.length <= 1) { showImageError('Debe quedar al menos una cámara.'); return; }
    const name = getCurrentCamera()?.name || 'esta cámara';
    if (!confirm(`¿Borrar "${name}"?`)) return;
    Store.deleteCamera(currentCameraId);
    currentCameraId = Store.getCameras()[0].id;
    populateCameraSelect();
    cameraSelect.value = currentCameraId;
    refreshCameraUI();
    syncCameraEditorFields();
    recalcExposure();
    persistSettings();
  });

  btnSavePaper.addEventListener('click', () => {
    const name = (paperName.value || '').trim() || 'Mi papel';
    const iso = parseFloat(paperIso.value);
    const reciprocityP = parseFloat(paperRec.value);
    const size = (paperSize.value || '').trim() || '4x5"';
    if (!isFinite(iso) || iso <= 0 || !isFinite(reciprocityP) || reciprocityP <= 0 || reciprocityP > 1) {
      showImageError('Revisa ISO (>0) y reciprocidad p (entre 0 y 1).');
      return;
    }
    showImageError('');
    const existing = Store.getPaperById(currentPaperId);
    if (existing) {
      Store.updatePaper(currentPaperId, { name, iso, reciprocityP, size });
    } else {
      const created = Store.addPaper({ name, iso, reciprocityP, size });
      currentPaperId = created.id;
    }
    populatePaperSelect();
    paperSelect.value = currentPaperId;
    refreshPaperUI();
    syncPaperEditorFields();
    recalcExposure();
    persistSettings();
  });

  btnNewPaper.addEventListener('click', () => {
    const created = Store.addPaper({
      name: 'Mi papel nuevo',
      iso: parseFloat(paperIso.value) || 3,
      reciprocityP: parseFloat(paperRec.value) || 0.85,
      size: (paperSize.value || '').trim() || '4x5"'
    });
    currentPaperId = created.id;
    populatePaperSelect();
    paperSelect.value = currentPaperId;
    refreshPaperUI();
    syncPaperEditorFields();
    recalcExposure();
    persistSettings();
  });

  btnDeletePaper.addEventListener('click', () => {
    const papers = Store.getPapers();
    if (papers.length <= 1) { showImageError('Debe quedar al menos un papel.'); return; }
    const name = getCurrentPaper()?.name || 'este papel';
    if (!confirm(`¿Borrar "${name}"?`)) return;
    Store.deletePaper(currentPaperId);
    currentPaperId = Store.getPapers()[0].id;
    populatePaperSelect();
    paperSelect.value = currentPaperId;
    refreshPaperUI();
    syncPaperEditorFields();
    recalcExposure();
    persistSettings();
  });

  btnFlipCamera.addEventListener('click', () => { flipCamera().catch(() => {}); });

  function updateEvCompUI() {
    evComp.value = String(evCompensation);
    evCompValue.textContent = `${evCompensation >= 0 ? '+' : ''}${evCompensation.toFixed(1)} EV`;
  }
  evComp.addEventListener('input', () => {
    evCompensation = parseFloat(evComp.value) || 0;
    updateEvCompUI();
    persistSettings();
    if (isWebcam && !pinholeEngine.isExposing) {
      // La EV suavizada es sin compensar: recalcExposure() suma el nuevo valor al instante
      recalcExposure();
    }
  });

  if (btnToggleUI) {
    btnToggleUI.addEventListener('click', () => {
      applyUiMode(isMinimalUI() ? 'classic' : 'minimal');
      persistSettings();
    });
  }

  // --- Init ---
  (function init() {
    const settings = Store.loadSettings();
    currentCameraId = settings.cameraId || Store.getCameras()[0]?.id || null;
    currentPaperId = settings.paperId || Store.getPapers()[0]?.id || null;
    webcamFacingMode = settings.facingMode === 'user' ? 'user' : 'environment';
    evCompensation = isFinite(Number(settings.evCompensation))
      ? Math.max(-6, Math.min(4, Number(settings.evCompensation)))
      : 0;
    applyUiMode(settings.uiMode === 'minimal' ? 'minimal' : 'classic');
    updateEvCompUI();
    updateFlipButtonLabel();

    populateCameraSelect();
    populatePaperSelect();
    refreshCameraUI();
    refreshPaperUI();
    resetDarkroomUI();
    updateNavState();
    updateSceneInfo(currentSceneKey);
    updateExposureUI();
  })();
});
