const { promises: fs } = require('fs');
const decode = require('audio-decode').default || require('audio-decode');
const Meyda = require('meyda');
const { computeBandEnergy, normalizeFeatures } = require('./features');
const { applyEMA, detectBeats, resampleToFPS, resampleBeatsToFPS } = require('./smoothing');

async function analyzeAudio(
  filePath,
  config,
  fps,
  start,
  duration
) {
  const audioBuffer = await fs.readFile(filePath);
  const decoded = await decode(audioBuffer);
  
  const sampleRate = decoded.sampleRate;
  const channelData = decoded.getChannelData(0);
  
  let startSample = Math.floor(start * sampleRate);
  let endSample = duration > 0 
    ? Math.min(channelData.length, Math.floor((start + duration) * sampleRate))
    : channelData.length;
    
  startSample = Math.max(0, startSample);
  endSample = Math.min(channelData.length, endSample);
  
  const samples = channelData.slice(startSample, endSample);
  const actualDuration = samples.length / sampleRate;
  
  const { frameWindow, hopSize, bandSplitHz, emaw, emab, normalize, beat } = config.audio;
  const analysisFPS = sampleRate / hopSize;
  
  const frameCount = Math.floor((samples.length - frameWindow) / hopSize) + 1;
  const level = new Float32Array(frameCount);
  const bass = new Float32Array(frameCount);
  const mid = new Float32Array(frameCount);
  const treble = new Float32Array(frameCount);
  const centroid = new Float32Array(frameCount);
  
  Meyda.sampleRate = sampleRate;
  Meyda.bufferSize = frameWindow;
  
  for (let i = 0; i < frameCount; i++) {
    const startIdx = i * hopSize;
    const frame = samples.slice(startIdx, startIdx + frameWindow);
    
    const features = Meyda.extract(['rms', 'powerSpectrum', 'spectralCentroid'], frame);
    
    level[i] = features.rms || 0;
    centroid[i] = features.spectralCentroid || 0;
    
    if (features.powerSpectrum) {
      const spectrum = features.powerSpectrum as Float32Array;
      const nyquist = sampleRate / 2;
      
      bass[i] = computeBandEnergy(spectrum, 0, bandSplitHz[0], sampleRate, frameWindow);
      mid[i] = computeBandEnergy(spectrum, bandSplitHz[0], bandSplitHz[1], sampleRate, frameWindow);
      treble[i] = computeBandEnergy(spectrum, bandSplitHz[1], nyquist, sampleRate, frameWindow);
    }
  }
  
  const levelSmoothed = applyEMA(level, emaw);
  const bassSmoothed = applyEMA(bass, emab);
  const midSmoothed = applyEMA(mid, emab);
  const trebleSmoothed = applyEMA(treble, emab);
  const centroidSmoothed = applyEMA(centroid, emab);
  
  const cooldownFrames = Math.floor((beat.cooldownMs / 1000) * analysisFPS);
  const beats = beat.enabled ? detectBeats(levelSmoothed, beat.threshold, cooldownFrames) : new Uint8Array(frameCount);
  
  const videoFrames = Math.floor(actualDuration * fps);
  
  const features = {
    duration: actualDuration,
    fps,
    frames: videoFrames,
    level: resampleToFPS(levelSmoothed, analysisFPS, fps, videoFrames),
    bass: resampleToFPS(bassSmoothed, analysisFPS, fps, videoFrames),
    mid: resampleToFPS(midSmoothed, analysisFPS, fps, videoFrames),
    treble: resampleToFPS(trebleSmoothed, analysisFPS, fps, videoFrames),
    centroid: resampleToFPS(centroidSmoothed, analysisFPS, fps, videoFrames),
    beat: resampleBeatsToFPS(beats, analysisFPS, fps, videoFrames)
  };
  
  if (normalize) {
    normalizeFeatures(features);
  }
  
  return features;
}

module.exports = { analyzeAudio };