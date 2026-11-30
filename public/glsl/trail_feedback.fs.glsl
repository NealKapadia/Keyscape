// Trail prepass, step 2: keep last frame's trails (faded) and add this frame's,
// so moving trails leave a glowing streak behind them.
uniform sampler2D tPrev;
uniform sampler2D tCurrent;
uniform float decay;
varying vec2 vUv;

void main() {
  vec4 prev = texture2D(tPrev, vUv) * decay;
  vec4 cur = texture2D(tCurrent, vUv);
  gl_FragColor = max(prev, cur);
}
