uniform sampler2D tDiffuse;
uniform sampler2D tTrails;
uniform float strength;
varying vec2 vUv;

void main() {
  vec4 base = texture2D(tDiffuse, vUv);
  vec3 trails = texture2D(tTrails, vUv).rgb;
  gl_FragColor = vec4(base.rgb + trails * strength, base.a);
}
