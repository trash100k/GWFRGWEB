// GLSL for the molten → brushed-steel cooling material.
// Injected into a MeshPhysicalMaterial via three-custom-shader-material (CSM),
// so the blade keeps full PBR lighting + envMap reflections while we drive the
// emissive heat ramp, the cooling front, and the liquid vertex wobble.

// Ashima 3D simplex noise (public domain / MIT). Used for the cooling front and
// the molten displacement.
export const GLSL_NOISE = /* glsl */ `
vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute( permute( permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

// 5-stop molten ramp (cold ember → white hot). Constants are sRGB hex converted
// toward linear (pow 2.2) so the emissive hue reads right after tonemapping.
export const GLSL_HEAT_COLOR = /* glsl */ `
vec3 heatColor(float t){
  vec3 c0 = vec3(0.102, 0.020, 0.000); // #1a0500
  vec3 c1 = vec3(0.420, 0.141, 0.000); // #6b2400
  vec3 c2 = vec3(0.831, 0.400, 0.102); // #d4661a
  vec3 c3 = vec3(1.000, 0.702, 0.278); // #ffb347
  vec3 c4 = vec3(1.000, 0.957, 0.878); // #fff4e0
  vec3 c = c0;
  c = mix(c, c1, smoothstep(0.00, 0.25, t));
  c = mix(c, c2, smoothstep(0.25, 0.50, t));
  c = mix(c, c3, smoothstep(0.50, 0.75, t));
  c = mix(c, c4, smoothstep(0.75, 1.00, t));
  return pow(c, vec3(2.2));
}
`;

export const BLADE_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uDisplace;
uniform float uDispAmp;
uniform float uNoiseScale;
varying vec3 vObjPos;
varying vec3 vViewNormalC;
varying vec3 vViewPosC;
varying vec2 vUvC;
${GLSL_NOISE}
void main() {
  vObjPos = position;
  vUvC = uv;
  float n = snoise(position * (uNoiseScale * 1.7) + vec3(0.0, uTime * 0.7, 0.0));
  float amp = uDisplace * uDispAmp;
  vec3 dpos = position + normal * n * amp;
  vViewNormalC = normalize(normalMatrix * normal);
  vViewPosC = (modelViewMatrix * vec4(dpos, 1.0)).xyz;
  csm_Position = dpos;
}
`;

export const BLADE_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uCool;
uniform float uNoiseScale;
uniform float uMinY;
uniform float uMaxY;
uniform float uEmissiveBoost;
uniform float uRim;
uniform vec3  uEmberColor;
uniform sampler2D uRoughMap;
uniform sampler2D uInlay;
uniform float uInlayRepeat;
uniform float uKnotGlow;
varying vec3 vObjPos;
varying vec3 vViewNormalC;
varying vec3 vViewPosC;
varying vec2 vUvC;
${GLSL_NOISE}
${GLSL_HEAT_COLOR}
void main() {
  // normalized position along the blade (0 = tip, 1 = guard)
  float h = clamp((vObjPos.y - uMinY) / max(uMaxY - uMinY, 0.0001), 0.0, 1.0);
  float nz = snoise(vObjPos * uNoiseScale + vec3(0.0, 0.0, uTime * 0.04));

  // moving cooling front: at uCool=0 everything is white hot, at uCool=1 all cold.
  float boundary = mix(1.30, -0.30, uCool);
  float hh = h + nz * 0.11;
  float localHeat = 1.0 - smoothstep(boundary, boundary + 0.24, hh);
  localHeat = clamp(localHeat, 0.0, 1.0);

  // emissive — only the hot metal is bright (HDR), so bloom stays emissive-only.
  vec3 hot = heatColor(localHeat);
  float emis = 0.10 + 3.7 * pow(localHeat, 1.6);
  vec3 emissive = hot * emis * uEmissiveBoost;

  // surface-tension glow line: a bright band travelling along the cooling front.
  float front = smoothstep(0.34, 0.5, localHeat) * (1.0 - smoothstep(0.5, 0.66, localHeat));
  emissive += vec3(1.0, 0.86, 0.62) * front * 1.7 * uEmissiveBoost;

  // hot fresnel rim — fades as it cools but leaves a faint warm edge.
  float fres = pow(1.0 - max(dot(normalize(vViewNormalC), normalize(-vViewPosC)), 0.0), 3.1);
  emissive += uEmberColor * fres * (0.14 + 0.86 * localHeat) * uRim;

  // ---- Celtic engraving (blade fuller only; hilt is y > 0) ----
  float bladeRegion = smoothstep(0.04, -0.04, vObjPos.y);
  float knot = texture2D(uInlay, vec2(vUvC.x, vUvC.y * uInlayRepeat)).r * bladeRegion;
  // the knot runs hotter than the body and cools LAST
  float knotHeat = clamp(localHeat * 1.18 + 0.06, 0.0, 1.0);
  emissive += heatColor(knotHeat) * (0.35 + 5.4 * pow(knotHeat, 1.4)) * knot * uEmissiveBoost;
  // residual ember pulse lingering in the etched lines once cold
  float pulse = 0.10 + 0.10 * sin(uTime * 1.6);
  emissive += uEmberColor * knot * pulse * (1.0 - localHeat) * uKnotGlow;

  csm_Emissive = emissive;

  // brushed micro-roughness; liquid reads glossier; etched grooves read rougher when cold.
  float brushed = texture2D(uRoughMap, vec2(vUvC.x, vUvC.y * 6.0)).r;
  float baseRough = mix(brushed, 0.11, localHeat);
  csm_Roughness = mix(baseRough, 0.66, knot * (1.0 - localHeat) * 0.8);
  csm_Metalness = mix(1.0, 0.62, localHeat);
}
`;
