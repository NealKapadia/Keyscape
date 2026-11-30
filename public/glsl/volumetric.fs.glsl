// Volumetric light cone: bright in the middle, soft at the edges,
// fading out the farther it gets from the light.
uniform vec3 lightColor;
uniform vec3 spotPosition;
uniform float attenuation;   // distance at which the beam fades to nothing
uniform float anglePower;    // higher = softer, thinner-looking edges
uniform float intensity;
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
  float dist = distance(spotPosition, vWorldPos);
  float fade = 1.0 - clamp(dist / attenuation, 0.0, 1.0);
  // Surfaces facing the camera (normal.z near 1) are the middle of the beam
  float edge = pow(abs(normalize(vNormal).z), anglePower);
  gl_FragColor = vec4(lightColor, fade * edge * intensity);
}
