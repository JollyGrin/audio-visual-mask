function applyEMA(values: Float32Array, alpha: number): Float32Array {
  const smoothed = new Float32Array(values.length);
  if (values.length === 0) return smoothed;
  
  smoothed[0] = values[0];
  for (let i = 1; i < values.length; i++) {
    smoothed[i] = alpha * values[i] + (1 - alpha) * smoothed[i - 1];
  }
  
  return smoothed;
}

function detectBeats(
  rms: Float32Array,
  threshold: number,
  cooldownFrames: number
): Uint8Array {
  const beats = new Uint8Array(rms.length);
  if (rms.length === 0) return beats;
  
  const windowSize = Math.min(20, rms.length);
  let lastBeatFrame = -cooldownFrames;
  
  for (let i = windowSize; i < rms.length; i++) {
    const windowStart = Math.max(0, i - windowSize);
    let mean = 0;
    
    for (let j = windowStart; j < i; j++) {
      mean += rms[j];
    }
    mean /= (i - windowStart);
    
    if (rms[i] > mean * threshold && i - lastBeatFrame >= cooldownFrames) {
      beats[i] = 1;
      lastBeatFrame = i;
    }
  }
  
  return beats;
}

function resampleToFPS(
  analysisValues: Float32Array,
  analysisFPS: number,
  targetFPS: number,
  totalFrames: number
): Float32Array {
  const resampled = new Float32Array(totalFrames);
  const ratio = analysisFPS / targetFPS;
  
  for (let i = 0; i < totalFrames; i++) {
    const sourceIndex = Math.floor(i * ratio);
    const fraction = (i * ratio) - sourceIndex;
    
    if (sourceIndex < analysisValues.length - 1) {
      resampled[i] = analysisValues[sourceIndex] * (1 - fraction) +
                     analysisValues[sourceIndex + 1] * fraction;
    } else {
      resampled[i] = analysisValues[Math.min(sourceIndex, analysisValues.length - 1)];
    }
  }
  
  return resampled;
}

function resampleBeatsToFPS(
  analysisBeats: Uint8Array,
  analysisFPS: number,
  targetFPS: number,
  totalFrames: number
): Uint8Array {
  const resampled = new Uint8Array(totalFrames);
  const ratio = analysisFPS / targetFPS;
  
  for (let i = 0; i < totalFrames; i++) {
    const sourceIndex = Math.round(i * ratio);
    if (sourceIndex < analysisBeats.length) {
      resampled[i] = analysisBeats[sourceIndex];
    }
  }
  
  return resampled;
}

module.exports = {
  applyEMA,
  detectBeats,
  resampleToFPS,
  resampleBeatsToFPS
};