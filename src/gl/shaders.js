import * as THREE from 'three';

export function createEnvUniforms(probes) {
  return {
    u_envWarm: { value: probes.envWarm },
    u_envMemory: { value: probes.envMemory },
    u_envNight: { value: probes.envNight },
    u_envWarmth: { value: 0.45 },
    u_envNightMix: { value: 0.7 },
    u_fogHalfExtents: { value: new THREE.Vector3(4.2, 2.8, 4.2) },
    u_fogRadius: { value: 1.4 },
    u_fogFadeDist: { value: 2.6 },
    u_time: { value: 0 },
  };
}

export const STORYBOOK_GLSL_HELPERS = /* glsl */`
uniform sampler2D u_envWarm;
uniform sampler2D u_envMemory;
uniform sampler2D u_envNight;
uniform float u_envWarmth;
uniform float u_envNightMix;
uniform vec3 u_fogHalfExtents;
uniform float u_fogRadius;
uniform float u_fogFadeDist;
uniform float u_time;

vec2 equirectUv(vec3 dir) {
  vec3 n = normalize(dir);
  return vec2(0.5 + atan(n.z, n.x) * 0.15915494, 0.5 + asin(clamp(n.y, -1.0, 1.0)) * 0.31830989);
}

vec3 sampleEnv(vec3 dir) {
  vec2 uv = equirectUv(dir);
  vec3 warm = texture2D(u_envWarm, uv).rgb;
  vec3 memory = texture2D(u_envMemory, uv).rgb;
  vec3 night = texture2D(u_envNight, uv).rgb;
  return mix(mix(night, warm, clamp(u_envWarmth, 0.0, 1.0)), memory, 1.0 - clamp(u_envNightMix, 0.0, 1.0));
}

float sdRoundedBox3(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - max(b - r, vec3(0.0));
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

vec3 applyStorybookFog(vec3 col, vec3 worldPos) {
  float edge = sdRoundedBox3(worldPos, u_fogHalfExtents, u_fogRadius);
  float fog = smoothstep(0.0, max(0.001, u_fogFadeDist), edge);
  return mix(col, sampleEnv(worldPos - cameraPosition), fog);
}
`;

const vertexShader = /* glsl */`
varying vec3 v_worldPos;
varying vec3 v_worldNormal;
varying vec2 v_uv;
varying float v_localY;
void main() {
  vec4 local = vec4(position, 1.0);
  vec3 localNormal = normal;
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
    mat3 basis = mat3(instanceMatrix);
    localNormal /= vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2]));
    localNormal = basis * localNormal;
  #endif
  vec4 world = modelMatrix * local;
  v_worldPos = world.xyz;
  v_worldNormal = (vec4(normalMatrix * localNormal, 0.0) * viewMatrix).xyz;
  v_uv = uv;
  v_localY = position.y;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragmentShader = /* glsl */`
varying vec3 v_worldPos;
varying vec3 v_worldNormal;
varying vec2 v_uv;
varying float v_localY;
uniform vec3 u_color;
uniform vec3 u_emissive;
uniform float u_emissiveIntensity;
uniform float u_specStrength;
uniform float u_glazeStrength;
uniform float u_aoStrength;
uniform float u_contactHeight;
uniform float u_opacity;
uniform vec3 u_bounceColor;
uniform float u_bounceStrength;
uniform vec2 u_uvRepeat;
uniform vec2 u_uvOffset;
uniform float u_roughnessContrast;
#ifdef STORYBOOK_MAP
  uniform sampler2D u_map;
  uniform mat3 u_mapTransform;
#endif
#ifdef STORYBOOK_BUMP
  uniform float u_bumpScale;
  #ifdef STORYBOOK_BUMP_MAP
    uniform sampler2D u_bumpMap;
    uniform mat3 u_bumpMapTransform;
  #endif
#endif
${STORYBOOK_GLSL_HELPERS}
float storybookLuminance(vec3 rgb) {
  return dot(rgb, vec3(0.2126, 0.7152, 0.0722));
}
void main() {
  vec3 N = normalize(v_worldNormal);
  #ifdef DOUBLE_SIDED
    N *= gl_FrontFacing ? 1.0 : -1.0;
  #endif
  vec2 surfaceUv = v_uv * u_uvRepeat + u_uvOffset;
  vec4 paint = vec4(u_color, u_opacity);
  float sheen = 1.0;
  #ifdef STORYBOOK_MAP
    vec4 texel = texture2D(u_map, (u_mapTransform * vec3(surfaceUv, 1.0)).xy);
    paint *= texel;
    sheen += u_roughnessContrast * (2.0 * storybookLuminance(texel.rgb) - 1.0);
  #endif
  #ifdef STORYBOOK_BUMP
    #ifdef STORYBOOK_BUMP_MAP
      float height = storybookLuminance(texture2D(u_bumpMap, (u_bumpMapTransform * vec3(surfaceUv, 1.0)).xy).rgb);
    #else
      float height = storybookLuminance(texel.rgb);
    #endif
    vec3 dPosX = dFdx(v_worldPos);
    vec3 dPosY = dFdy(v_worldPos);
    float dHdx = dFdx(height);
    float dHdy = dFdy(height);
    vec3 acrossY = cross(dPosY, N);
    vec3 acrossX = cross(N, dPosX);
    float det = dot(dPosX, acrossY);
    if (abs(det) > 1e-12) {
      vec3 surfGrad = acrossY * dHdx + acrossX * dHdy;
      vec3 normalStep = (u_bumpScale / det) * surfGrad;
      N = normalize(N - normalStep * (0.45 / max(0.45, length(normalStep))));
    }
  #endif
  vec3 V = normalize(v_worldPos - cameraPosition);
  vec3 diff = sampleEnv(N);
  vec3 spec = sampleEnv(reflect(V, N));
  vec3 albedo = paint.rgb;
  float contact = smoothstep(0.0, max(0.001, u_contactHeight), abs(v_worldPos.y));
  vec3 diffuse = albedo * (vec3(0.11) + diff * 0.92) * mix(1.0 - u_aoStrength, 1.0, contact);
  vec3 bounce = albedo * u_bounceColor * u_bounceStrength * max(-N.y, 0.0);
  float grazing = 0.23 + 0.30 * pow(1.0 - clamp(dot(N, -V), 0.0, 1.0), 3.0);
  float key = clamp((dot(N, normalize(vec3(-0.4, 0.85, 0.35))) + 0.32) / 1.32, 0.0, 1.0);
  vec3 toothPos = v_worldPos * 245.0;
  float tooth = sin(toothPos.x) * sin(toothPos.y + toothPos.z);
  float toothFade = 1.0 - smoothstep(0.5, 2.0, length(fwidth(toothPos)));
  vec3 col = diffuse * (1.0 + 0.035 * tooth * toothFade) + bounce
    + albedo * vec3(0.085, 0.058, 0.039) * key
    + (albedo * albedo * albedo * u_specStrength
      + mix(vec3(1.0), albedo, 0.35) * u_glazeStrength) * spec * grazing * max(0.0, sheen);
  #ifdef STORYBOOK_EMISSIVE_MAP
  col += u_emissive * u_emissiveIntensity * texel.rgb;
  #else
  col += u_emissive * u_emissiveIntensity;
  #endif
  gl_FragColor = vec4(applyStorybookFog(col, v_worldPos), paint.a);
  #include <colorspace_fragment>
}
`;

export function createStorybookMaterial(envUniforms, opts = {}) {
  const {
    color = '#d8c4a8', emissive = '#000000', emissiveIntensity = 0, specStrength = 2.6,
    aoStrength = 0.35, contactHeight = 0.25, opacity = 1, transparent = false,
    doubleSide = false, map = null, bounceColor = '#2a221d', bounceStrength = 0.22,
    uvRepeat = [1, 1], uvOffset = [0, 0], bumpMap = null, bumpFromMap = false,
    bumpScale = 0, emissiveFromMap = false, roughnessContrast = 0.25, glazeStrength = 0,
  } = opts;
  if (map?.matrixAutoUpdate) map.updateMatrix();
  if (bumpMap?.matrixAutoUpdate) bumpMap.updateMatrix();
  const defines = {};
  if (map) defines.STORYBOOK_MAP = 1;
  if (emissiveFromMap && map) defines.STORYBOOK_EMISSIVE_MAP = 1;
  if (bumpMap || (bumpFromMap && map)) defines.STORYBOOK_BUMP = 1;
  if (bumpMap) defines.STORYBOOK_BUMP_MAP = 1;
  const uniforms = {
    ...envUniforms,
    u_color: { value: new THREE.Color(color) },
    u_emissive: { value: new THREE.Color(emissive) },
    u_emissiveIntensity: { value: emissiveIntensity },
    u_specStrength: { value: specStrength },
    u_glazeStrength: { value: THREE.MathUtils.clamp(glazeStrength, 0, 0.65) },
    u_aoStrength: { value: aoStrength },
    u_contactHeight: { value: contactHeight },
    u_opacity: { value: opacity },
    u_map: { value: map },
    u_mapTransform: { value: map?.matrix ?? new THREE.Matrix3() },
    u_uvRepeat: { value: new THREE.Vector2(...uvRepeat) },
    u_uvOffset: { value: new THREE.Vector2(...uvOffset) },
    u_bumpMap: { value: bumpMap },
    u_bumpMapTransform: { value: bumpMap?.matrix ?? new THREE.Matrix3() },
    u_bumpScale: { value: bumpScale },
    u_roughnessContrast: { value: roughnessContrast },
    u_bounceColor: { value: new THREE.Color(bounceColor) },
    u_bounceStrength: { value: bounceStrength },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, transparent, opacity,
    defines,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: !transparent, toneMapped: false,
  });
  material.userData.uniforms = uniforms;
  return material;
}
