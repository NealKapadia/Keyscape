// Final pass: add the accumulated note trails on top of the rendered scene
uniform sampler2D tDiffuse;   // the scene (filled in by ShaderPass)
uniform sampler2D tTrails;    // output of the trail prepass
uniform float strength;
varying vec2 vUv;

void main() {
  vec4 base = texture2D(tDiffuse, vUv);
  vec3 trails = texture2D(tTrails, vUv).rgb;
  gl_FragColor = vec4(base.rgb + trails * strength, base.a);
}
