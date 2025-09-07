interface AudioFeatures {
  duration: number;
  fps: number;
  frames: number;
  level: Float32Array;
  bass: Float32Array;
  mid: Float32Array;
  treble: Float32Array;
  centroid?: Float32Array;
  beat: Uint8Array;
}

function frequencyToIndex(freq: number, sampleRate: number, fftSize: number): number {
  return Math.round(freq * fftSize / sampleRate);
}

function computeBandEnergy(
  spectrum: Float32Array,
  lowFreq: number,
  highFreq: number,
  sampleRate: number,
  fftSize: number
): number {
  const lowIndex = frequencyToIndex(lowFreq, sampleRate, fftSize);
  const highIndex = frequencyToIndex(highFreq, sampleRate, fftSize);
  
  let sum = 0;
  for (let i = lowIndex; i <= highIndex && i < spectrum.length; i++) {
    sum += spectrum[i];
  }
  
  return sum / (highIndex - lowIndex + 1);
}

function computePercentile(values: Float32Array, percentile: number): number {
  const sorted = Array.from(values).sort((a, b) => a - b);
  const index = Math.floor(sorted.length * percentile / 100);
  return sorted[Math.min(index, sorted.length - 1)];
}

function normalizeFeatures(features: AudioFeatures): void {
  const normalize = (arr: Float32Array) => {
    const p95 = computePercentile(arr, 95);
    if (p95 > 0) {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.min(1.0, arr[i] / p95);
      }
    }
  };

  normalize(features.level);
  normalize(features.bass);
  normalize(features.mid);
  normalize(features.treble);
  if (features.centroid) {
    normalize(features.centroid);
  }
}

module.exports = {
  frequencyToIndex,
  computeBandEnergy,
  computePercentile,
  normalizeFeatures
};