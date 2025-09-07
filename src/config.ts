interface ShaderConfig {
  seed: number;
  speed: number;
  colorMode: 'rainbow' | 'duotone' | 'custom';
  duotone: [string, string];
  glowIntensity: number;
  maskFeatherPx: number;
}

interface AudioConfig {
  frameWindow: number;
  hopSize: number;
  sampleDownmix: 'mono' | 'l/r';
  emaw: number;
  emab: number;
  normalize: boolean;
  beat: {
    enabled: boolean;
    threshold: number;
    cooldownMs: number;
  };
  bandSplitHz: [number, number];
}

interface RenderConfig {
  framesChunk: number;
  antialias: boolean;
  pixelRatio: number;
}

interface Config {
  shader: ShaderConfig;
  audio: AudioConfig;
  render: RenderConfig;
}

const defaultConfig = {
  shader: {
    seed: 1,
    speed: 1.0,
    colorMode: 'rainbow',
    duotone: ['#f8ffae', '#43c6ac'],
    glowIntensity: 0.75,
    maskFeatherPx: 3.0
  },
  audio: {
    frameWindow: 1024,
    hopSize: 512,
    sampleDownmix: 'mono',
    emaw: 0.6,
    emab: 0.5,
    normalize: true,
    beat: {
      enabled: true,
      threshold: 1.6,
      cooldownMs: 140
    },
    bandSplitHz: [200, 2000]
  },
  render: {
    framesChunk: 200,
    antialias: true,
    pixelRatio: 1.0
  }
};

module.exports = {
  defaultConfig
};