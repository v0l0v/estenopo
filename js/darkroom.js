// Darkroom: simulación del laboratorio de revelado con riesgos reales.
// Etapas: ready -> developing -> stopping -> stopped -> fixing -> fixed -> positive

class Darkroom {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStateChange = null;
    this.onTick = null;
    this.timer = null;
    this.agitateTimeout = null;
    this.stageTimeout = null;
    this.reset();
  }

  reset() {
    this.stopTimer();
    this.stage = 'ready';
    this.negativeData = null;
    this.developedNegativeData = null;
    this.currentData = null;
    this.isAgitating = false;
    this.devSeconds = 0;
    this.effectiveDevSeconds = 0;
    this.chemicalFog = 0.0;
    this.devRatio = 0.0;
    this.devVerdict = 'Sin revelar';
    this.paperTone = 'classic';
    this.clearCanvas();
  }

  clearCanvas() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.agitateTimeout) {
      clearTimeout(this.agitateTimeout);
      this.agitateTimeout = null;
    }
    if (this.stageTimeout) {
      clearTimeout(this.stageTimeout);
      this.stageTimeout = null;
    }
  }

  loadNegative(negativeImageData) {
    this.stopTimer();
    this.negativeData = negativeImageData;
    this.developedNegativeData = null;
    this.isAgitating = false;
    this.stage = 'ready';
    this.devSeconds = 0;
    this.effectiveDevSeconds = 0;
    this.chemicalFog = 0.0;
    this.devRatio = 0.0;
    this.devVerdict = 'Sin revelar';

    const w = this.canvas.width;
    const h = this.canvas.height;
    this.currentData = this.ctx.createImageData(w, h);
    for (let i = 0; i < this.currentData.data.length; i += 4) {
      this.currentData.data[i] = 248;
      this.currentData.data[i + 1] = 248;
      this.currentData.data[i + 2] = 242;
      this.currentData.data[i + 3] = 255;
    }
    this.render();
    this.notifyState();
  }

  agitate() {
    window.fotolataAudio?.playTraySlosh?.();
    if (this.agitateTimeout) {
      clearTimeout(this.agitateTimeout);
      this.agitateTimeout = null;
    }
    this.isAgitating = true;
    this.render();
    this.agitateTimeout = setTimeout(() => {
      this.agitateTimeout = null;
      this.isAgitating = false;
      this.render();
    }, 600);
  }

  startDeveloping() {
    if (!this.negativeData || this.stage !== 'ready') return;
    this.stage = 'developing';
    this.devSeconds = 0;
    this.effectiveDevSeconds = 0;
    this.chemicalFog = 0.0;
    this.notifyState();
    window.fotolataAudio?.startDarkroomAmbient?.();
    this.agitate();

    this.stopTimer();
    const intervalMs = 100;
    this.timer = setInterval(() => {
      const dt = intervalMs / 1000;
      this.devSeconds += dt;
      const speedMultiplier = this.isAgitating ? 1.6 : 1.0;
      this.effectiveDevSeconds += dt * speedMultiplier;
      this.updateChemicalReaction();
      this.render();
      if (this.onTick) this.onTick(this.devSeconds, this.effectiveDevSeconds, this.chemicalFog);
    }, intervalMs);
  }

  updateChemicalReaction() {
    if (!this.negativeData || !this.currentData) return;
    const src = this.negativeData.data;
    const dst = this.currentData.data;
    const eff = this.effectiveDevSeconds;

    if (eff > 16.0) {
      const excess = eff - 16.0;
      this.chemicalFog = Math.min(1.0, excess / 14.0);
    } else {
      this.chemicalFog = 0.0;
    }

    const reactionProgress = Math.min(1.0, eff / 11.0);

    for (let i = 0; i < src.length; i += 4) {
      const targetVal = src[i];
      const diff = 248 - targetVal;
      const threshold = Math.min(1.0, Math.max(0, (reactionProgress * 1.35) - ((255 - targetVal) / 255) * 0.35));
      let currentVal = Math.round(248 - diff * threshold);

      if (this.chemicalFog > 0) {
        currentVal = Math.max(0, Math.round(currentVal * (1 - this.chemicalFog * 0.75) - (this.chemicalFog * 60)));
      }

      dst[i] = currentVal;
      dst[i + 1] = currentVal;
      dst[i + 2] = currentVal;
      dst[i + 3] = 255;
    }
  }

  applyStopBath(onComplete) {
    if (this.stage !== 'developing') return;
    this.stopTimer();
    this.stage = 'stopping';
    this.agitate();

    const eff = this.effectiveDevSeconds;
    this.devRatio = eff / 11.0;

    if (eff < 6.0) {
      this.devVerdict = 'Sub-revelado severo: retirado demasiado pronto. La emulsión está débil y lechosa.';
    } else if (eff < 8.5) {
      this.devVerdict = 'Sub-revelado leve: negros suaves y falta de contraste.';
    } else if (eff <= 14.5 && this.chemicalFog === 0) {
      this.devVerdict = '¡Revelado magistral! Contraste y densidad de plata en su punto exacto.';
    } else if (eff <= 17.5 && this.chemicalFog < 0.15) {
      this.devVerdict = 'Revelado denso: sombras empastadas con leve velo incipiente.';
    } else {
      this.devVerdict = 'Velo químico catastrófico: el revelador actuó demasiado tiempo y oxidó la plata.';
    }

    this.notifyState();
    if (this.stageTimeout) clearTimeout(this.stageTimeout);
    this.stageTimeout = setTimeout(() => {
      this.stageTimeout = null;
      this.stage = 'stopped';
      this.notifyState();
      if (onComplete) onComplete();
    }, 1200);
  }

  applyFixer(onComplete) {
    if (this.stage !== 'stopped') return;
    this.stage = 'fixing';
    this.notifyState();
    this.agitate();
    if (this.stageTimeout) clearTimeout(this.stageTimeout);
    this.stageTimeout = setTimeout(() => {
      this.stageTimeout = null;
      this.stage = 'fixed';
      this.notifyState();
      if (onComplete) onComplete();
    }, 1800);
  }

  createPositive(pinholeEngine, tone = 'classic') {
    if (!this.currentData || !pinholeEngine) return;
    if (!this.developedNegativeData) {
      this.developedNegativeData = new ImageData(
        new Uint8ClampedArray(this.currentData.data),
        this.currentData.width,
        this.currentData.height
      );
    }
    this.paperTone = tone;
    this.stage = 'positive';
    this.notifyState();
    window.fotolataAudio?.playCanResonance?.(520, 0.4, 0.2);

    const devReport = { chemicalFog: this.chemicalFog, devRatio: this.devRatio };
    this.currentData = pinholeEngine.createContactPositive(this.developedNegativeData, tone, devReport);
    this.render();
  }

  notifyState() {
    if (this.onStateChange) this.onStateChange(this.stage, this.devVerdict);
  }

  render() {
    if (!this.currentData || !this.ctx) return;
    this.ctx.putImageData(this.currentData, 0, 0);
    if (this.isAgitating) {
      this.ctx.fillStyle = 'rgba(255, 50, 50, 0.10)';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}

window.Darkroom = Darkroom;
