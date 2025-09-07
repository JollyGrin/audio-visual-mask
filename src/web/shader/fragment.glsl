precision highp float;

uniform float u_time;
uniform float u_level;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_beat;
uniform vec2  u_res;
uniform sampler2D u_mask;
uniform float u_glow;
uniform float u_maskFeatherPx;

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  
  vec2 u = f * f * (3.0 - 2.0 * f);
  
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

vec3 palette(float t) {
  float hue = mod(t * 0.1 + u_bass * 0.15 - u_treble * 0.08, 1.0);
  float s = 0.8 + 0.2 * u_level;
  float l = 0.45 + 0.25 * u_mid;
  
  vec3 c = clamp(abs(mod(hue * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  c = c * c * (3.0 - 2.0 * c);
  float m = l - s * 0.5;
  return m + s * c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = (uv - 0.5) * vec2(u_res.x / u_res.y, 1.0);
  
  float spd = mix(0.05, 0.40, u_level);
  float n = 0.0;
  vec2 q = p;
  
  for (int i = 0; i < 4; i++) {
    n += (0.5 / float(i + 1)) * noise(q * 2.0 + u_time * spd * float(i + 1));
    q *= 1.9;
  }
  
  float pulse = smoothstep(0.0, 1.0, u_beat) * 0.5;
  
  vec3 col = palette(n + pulse);
  
  float maskA = texture2D(u_mask, uv).a;
  
  if (u_maskFeatherPx > 0.0) {
    float d = fwidth(maskA) * u_maskFeatherPx;
    maskA = smoothstep(0.0, d, maskA);
  }
  
  float glow = u_glow * smoothstep(0.0, 1.0, maskA) * (0.2 + 0.8 * u_level);
  vec3 bg = vec3(0.0);
  vec3 finalCol = mix(bg, col + glow, maskA);
  
  gl_FragColor = vec4(finalCol, 1.0);
}