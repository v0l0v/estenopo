// Pinhole Engine: simulación de cámara estenopeica.
// - Modo foto: genera negativo a partir de una imagen estática y el tiempo de exposición.
// - Modo webcam: acumula fotogramas reales (las partes en movimiento se desvanecen).
// La acumulación se hace en luz lineal (sRGB des-gamma): la densidad del
// negativo responde a la exposición relativa H = (L / L_ref) * (t / t_objetivo).

const SRGB_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  SRGB_LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

class PinholeEngine {
  constructor(width = 800, height = 500) {
    this.width = width;
    this.height = height;

    this.sourceCanvas = document.createElement('canvas');
    this.sourceCanvas.width = width;
    this.sourceCanvas.height = height;
    this.sourceCtx = this.sourceCanvas.getContext('2d', { willReadFrequently: true });

    this.outputCanvas = document.createElement('canvas');
    this.outputCanvas.width = width;
    this.outputCanvas.height = height;
    this.outputCtx = this.outputCanvas.getContext('2d');

    this.accumR = new Float32Array(width * height);
    this.accumG = new Float32Array(width * height);
    this.accumB = new Float32Array(width * height);
    this.workLum = new Float32Array(width * height);

    this.frameCount = 0;
    this.isExposing = false;
    this.exposureStartTime = 0;
    this.totalExposureTime = 0;
    this.referenceLuminance = null;

    this.curvatures = {
      cilindrica: 0.65,
      cuadrada: 0.15,
      panoramica: 0.95
    };
    this.currentCan = 'cilindrica';
    this.targetScene = null;
  }

  setCanType(type) {
    if (this.curvatures[type] !== undefined) this.currentCan = type;
  }

  setSceneMetadata(sceneMeta) {
    this.targetScene = sceneMeta || null;
  }

  // Luminancia lineal media de la escena que produce gris medio al exposar
  // el tiempo objetivo. Si no se conoce, se usa la media del propio fotograma.
  setReferenceLuminance(luma) {
    this.referenceLuminance = (isFinite(luma) && luma > 0.005) ? Number(luma) : null;
  }

  reset() {
    this.isExposing = false;
    this.frameCount = 0;
    this.totalExposureTime = 0;
    this.exposureStartTime = 0;
    this.accumR.fill(0);
    this.accumG.fill(0);
    this.accumB.fill(0);
  }

  startExposure() {
    this.reset();
    this.isExposing = true;
    this.exposureStartTime = performance.now();
  }

  stopExposure() {
    if (!this.isExposing) return this.totalExposureTime;
    this.isExposing = false;
    this.totalExposureTime = (performance.now() - this.exposureStartTime) / 1000;
    return this.totalExposureTime;
  }

  _drawCover(ctx, el, w, h, mirror = false) {
    const srcW = el.tagName === 'VIDEO' ? el.videoWidth : (el.naturalWidth || el.width || w);
    const srcH = el.tagName === 'VIDEO' ? el.videoHeight : (el.naturalHeight || el.height || h);
    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (srcW > 0 && srcH > 0) {
      const targetRatio = w / h;
      const srcRatio = srcW / srcH;
      if (srcRatio > targetRatio) {
        sw = srcH * targetRatio;
        sx = (srcW - sw) / 2;
      } else if (srcRatio < targetRatio) {
        sh = srcW / targetRatio;
        sy = (srcH - sh) / 2;
      }
    }
    if (mirror) {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(el, sx, sy, sw, sh, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(el, sx, sy, sw, sh, 0, 0, w, h);
    }
  }

  // Acumula un frame real (webcam/vídeo). Esto crea el efecto fantasma.
  captureFrame(sourceElement, { mirror = false } = {}) {
    if (!this.isExposing || !sourceElement) return;
    const w = this.width;
    const h = this.height;
    try {
      this._drawCover(this.sourceCtx, sourceElement, w, h, mirror);
    } catch (_) {
      return; // vídeo no listo todavía
    }
    const imgData = this.sourceCtx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const len = w * h;
    for (let i = 0; i < len; i++) {
      const idx = i * 4;
      this.accumR[i] += SRGB_LINEAR[data[idx]];
      this.accumG[i] += SRGB_LINEAR[data[idx + 1]];
      this.accumB[i] += SRGB_LINEAR[data[idx + 2]];
    }
    this.frameCount++;
  }

  getExposureRatio() {
    const ideal = (this.targetScene && this.targetScene.idealTime) ? this.targetScene.idealTime : 12.0;
    return Math.max(0.05, this.totalExposureTime / ideal);
  }

  _sourceReady(el) {
    if (!el) return false;
    if (el.tagName === 'VIDEO') return el.readyState >= 2 && el.videoWidth > 0;
    if (el.tagName === 'IMG') return el.complete && el.naturalWidth > 0;
    return true;
  }

  // Genera el negativo. Si hay acumulación real (webcam), la usa.
  // Si no, usa la imagen estática. En ambos casos la exposición se evalúa
  // en luz lineal: H = (L_píxel / L_referencia) * (t_real / t_objetivo).
  generateNegativeFromSource(baseImageElement) {
    const w = this.width;
    const h = this.height;
    const len = w * h;
    const hasAccumulation = this.frameCount > 0;

    let baseData = null;
    if (!hasAccumulation) {
      this.sourceCtx.clearRect(0, 0, w, h);
      if (this._sourceReady(baseImageElement)) {
        try { this._drawCover(this.sourceCtx, baseImageElement, w, h, false); } catch (_) {}
      } else {
        // fondo neutro si no hay imagen
        this.sourceCtx.fillStyle = '#808080';
        this.sourceCtx.fillRect(0, 0, w, h);
      }
      baseData = this.sourceCtx.getImageData(0, 0, w, h).data;
    }

    // Promedio de luminancia lineal por píxel (des-hace el gamma sRGB)
    const workLum = this.workLum;
    let lumSum = 0;
    for (let i = 0; i < len; i++) {
      let lum;
      if (hasAccumulation) {
        const r = this.accumR[i] / this.frameCount;
        const g = this.accumG[i] / this.frameCount;
        const b = this.accumB[i] / this.frameCount;
        lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      } else {
        const idx = i * 4;
        lum = 0.2126 * SRGB_LINEAR[baseData[idx]]
          + 0.7152 * SRGB_LINEAR[baseData[idx + 1]]
          + 0.0722 * SRGB_LINEAR[baseData[idx + 2]];
      }
      workLum[i] = lum;
      lumSum += lum;
    }

    const imgData = this.outputCtx.createImageData(w, h);
    const data = imgData.data;
    const curvature = this.curvatures[this.currentCan] || 0.5;
    const centerX = w / 2;
    const centerY = h / 2;
    const maxRadius = Math.hypot(centerX, centerY);
    const expRatio = this.getExposureRatio();

    // Luminancia de referencia: la del fotómetro en modo cámara, o la media
    // de la imagen en modo estático. Al exponer el tiempo recomendado, el
    // promedio de la escena cae en gris medio.
    const meanLum = lumSum / len;
    const refLum = Math.max(0.02, this.referenceLuminance || meanLum);

    for (let y = 0; y < h; y++) {
      const dy = y - centerY;
      for (let x = 0; x < w; x++) {
        const dx = x - centerX;
        let sx = x;
        let sy = y;
        if (curvature > 0.05) {
          const nx = dx / centerX;
          const ny = dy / centerY;
          const r2 = nx * nx + ny * ny;
          const factor = 1 + curvature * 0.32 * r2;
          sx = Math.round(centerX + dx * factor);
          sy = Math.round(centerY + dy * factor);
        }

        const destIdx = (y * w + x) * 4;
        if (sx < 0 || sx >= w || sy < 0 || sy >= h) {
          data[destIdx] = 248; data[destIdx + 1] = 248; data[destIdx + 2] = 244; data[destIdx + 3] = 255;
          continue;
        }

        // Viñeteo óptico (cos4 aproximado), aplicado a la luz lineal
        const dist = Math.hypot(dx, dy);
        const vignette = Math.max(0, 1 - Math.pow(dist / maxRadius, 2.0) * 0.65);
        const H = (workLum[sy * w + sx] / refLum) * expRatio * vignette;

        // Curva característica: mucha luz -> negativo denso/oscuro
        const density = 1 - Math.exp(-0.85 * H);
        let negVal = 255 * (1 - density);

        // Solarización suave en sobreexposición extrema
        if (expRatio > 2.8 && H > 2.4) {
          const t = Math.min(1, (expRatio - 2.8) / 1.5);
          negVal = negVal * (1 - t) + Math.min(255, 255 * (density - 0.65) * 0.7) * t;
        }

        negVal = Math.max(0, Math.min(255, negVal));
        const grain = (Math.random() - 0.5) * 12;
        negVal = Math.max(0, Math.min(255, negVal + grain));

        data[destIdx] = negVal;
        data[destIdx + 1] = negVal;
        data[destIdx + 2] = negVal;
        data[destIdx + 3] = 255;
      }
    }

    return imgData;
  }

  // Positivo por contacto. devReport: { chemicalFog: 0..1, devRatio }
  createContactPositive(negativeImageData, tone = 'classic', devReport = {}) {
    const w = negativeImageData.width;
    const h = negativeImageData.height;
    const posData = this.outputCtx.createImageData(w, h);
    const src = negativeImageData.data;
    const dst = posData.data;

    let rMult = 1.0, gMult = 1.0, bMult = 1.0;
    if (tone === 'warm') { rMult = 1.10; gMult = 0.98; bMult = 0.82; }
    else if (tone === 'selenium') { rMult = 0.94; gMult = 0.96; bMult = 1.08; }

    const chemicalFog = Math.max(0, Math.min(1, devReport.chemicalFog || 0));
    const devRatio = devReport.devRatio !== undefined ? devReport.devRatio : 1.0;

    for (let i = 0; i < src.length; i += 4) {
      const negVal = src[i];
      let posVal = 255 - negVal;

      if (devRatio < 0.7) {
        posVal = posVal * (0.4 + devRatio * 0.6);
      } else {
        posVal = Math.pow(posVal / 255, 1.25) * 255;
      }

      if (chemicalFog > 0) {
        const fogVal = 40 + (chemicalFog * 130);
        posVal = posVal * (1 - chemicalFog * 0.8) + (fogVal * chemicalFog);
      }

      dst[i] = Math.max(0, Math.min(255, posVal * rMult));
      dst[i + 1] = Math.max(0, Math.min(255, posVal * gMult));
      dst[i + 2] = Math.max(0, Math.min(255, posVal * bMult));
      dst[i + 3] = 255;
    }

    return posData;
  }
}

window.PinholeEngine = PinholeEngine;
