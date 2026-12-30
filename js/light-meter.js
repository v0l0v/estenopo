// Fotómetro para la cámara del dispositivo (webcam / móvil).
//
// La cámara digital entrega píxeles codificados en sRGB (gamma ≈ 2.2) y
// normaliza la escena mediante su autoexposición (AEC). Para estimar la EV100
// de la escena se linealiza la señal, se aplica una medición ponderada al
// centro y se recortan los extremos (percentiles 5–95) para que un foco o un
// rincón oscuro no alteren la lectura.
//
// Calibración: un gris medio autoexpuesto (Y_lineal ≈ 0.18) se toma como
// referencia de luz diurna (EV ≈ 14.5). La compensación EV permite ajustar la
// lectura a cada dispositivo o a una medición conocida de la escena.

(function () {
  const SRGB_LUT = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    SRGB_LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  const MID_GRAY = 0.18;
  const EV_REF = 14.5; // EV100 asignada a un gris medio autoexpuesto

  function linearChannel(v) {
    return SRGB_LUT[Math.max(0, Math.min(255, v | 0))];
  }

  // EV100 a partir de la luminancia lineal media de la escena (0..1).
  function evFromLinearLuma(linearLuma, compensationEV = 0) {
    const Y = Number(linearLuma);
    const comp = Number(compensationEV) || 0;
    if (!isFinite(Y) || Y <= 0) return null;
    return Math.log2(Math.max(1e-4, Y) / MID_GRAY) + EV_REF + comp;
  }

  // Aproximación de iluminancia incidente para EV100 (C ≈ 250 lx).
  function evToApproxLux(ev) {
    const v = Number(ev);
    if (!isFinite(v)) return null;
    return 2.5 * Math.pow(2, v);
  }

  function formatLux(lux) {
    if (!isFinite(lux) || lux == null) return '—';
    if (lux >= 1000) return `${Math.round(lux / 1000)}k lux`;
    return `${Math.round(lux)} lux`;
  }

  // Muestrea el vídeo y devuelve luma sRGB, luminancia lineal y EV estimada.
  function measureVideo(videoElement, compensationEV = 0) {
    if (!videoElement || videoElement.readyState < 2 || !videoElement.videoWidth) return null;
    const w = 64;
    const h = 40;
    const c = measureVideo._canvas || (measureVideo._canvas = document.createElement('canvas'));
    if (c.width !== w) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d', { willReadFrequently: true });
    let data;
    try {
      ctx.drawImage(videoElement, 0, 0, w, h);
      data = ctx.getImageData(0, 0, w, h).data;
    } catch (_) {
      return null;
    }

    const samples = [];
    let srgbSum = 0;
    let linearSum = 0;
    for (let y = 0; y < h; y++) {
      const ny = (y + 0.5) / h - 0.5;
      for (let x = 0; x < w; x++) {
        const nx = (x + 0.5) / w - 0.5;
        const idx = (y * w + x) * 4;
        const Y = 0.2126 * linearChannel(data[idx])
          + 0.7152 * linearChannel(data[idx + 1])
          + 0.0722 * linearChannel(data[idx + 2]);
        // Ponderación al centro (medidor promedio ponderado al centro)
        const dist = Math.hypot(nx / 0.5, ny / 0.5);
        const weight = 1 + 1.2 * Math.max(0, 1 - dist);
        samples.push({ Y, weight });
        srgbSum += 0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2];
        linearSum += Y;
      }
    }

    samples.sort((a, b) => a.Y - b.Y);
    const lo = Math.floor(samples.length * 0.05);
    const hi = Math.floor(samples.length * 0.95);
    let weightSum = 0;
    let weightedYSum = 0;
    for (let i = lo; i < hi; i++) {
      weightSum += samples[i].weight;
      weightedYSum += samples[i].Y * samples[i].weight;
    }

    const trimmedLinear = weightSum > 0 ? weightedYSum / weightSum : linearSum / samples.length;
    const rawEv = evFromLinearLuma(trimmedLinear, 0);
    const comp = Number(compensationEV) || 0;
    return {
      luma: srgbSum / samples.length,
      linearLuma: trimmedLinear,
      meanLinearLuma: linearSum / samples.length,
      rawEv,
      ev: rawEv == null ? null : rawEv + comp
    };
  }

  window.EstenopoLightMeter = {
    MID_GRAY, EV_REF, SRGB_LUT,
    linearChannel, evFromLinearLuma, evToApproxLux, formatLux, measureVideo
  };
})();
