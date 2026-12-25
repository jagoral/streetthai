/** One triangle that covers the whole canvas. */
export const coverVertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.;
  gl_Position = vec4(p, 0, 1);
}`;

/** Adds the pictures of the lights, each with its own strength, colour and pool. */
const lane = (lights: number) => `
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform sampler2DArray whole, close, served, stolen;
uniform sampler2D wholeHue, closeHue, servedHue, stolenHue;
uniform vec4 closeAt, servedAt, stolenAt, view;
uniform vec4 light[${lights}];
uniform vec4 pool[${lights}];
uniform int closeLayer[${lights}], servedLayer[${lights}];
uniform vec3 wok;
uniform vec4 head;
uniform vec4 eyes[2];
uniform vec2 state;
uniform float shape, time, lid, words, fire;
float hash(vec2 p) {
  vec3 q = fract(p.xyx * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float bright(float c) {
  c = pow(c, 2.2);
  return c / (1.004 - c);
}
vec2 inBox(vec2 u, vec4 box) {
  return clamp((u - box.xy) / (box.zw - box.xy), 0., 1.);
}
float share(vec2 u, vec4 box) {
  vec2 at = (u - box.xy) / (box.zw - box.xy);
  vec2 edge = smoothstep(vec2(0), vec2(.03), at) * smoothstep(vec2(0), vec2(.03), 1. - at);
  return edge.x * edge.y;
}
vec3 shares;
float lash;
float lit(vec2 u, int i) {
  float a = 0.;
  if (shares.y < 1. || servedLayer[i] < 0) {
    float near = closeLayer[i] < 0 ? 0. : shares.x;
    if (near < 1.) a = bright(texture(whole, vec3(u, i)).r);
    if (near > 0.) a = mix(a, bright(texture(close, vec3(inBox(u, closeAt), closeLayer[i])).r), near);
  }
  if (shares.y > 0. && servedLayer[i] >= 0) {
    float b = shares.z < 1. ? bright(texture(served, vec3(inBox(u, servedAt), servedLayer[i])).r) : 0.;
    if (shares.z > 0.) b = mix(b, bright(texture(stolen, vec3(inBox(u, stolenAt), servedLayer[i])).r), shares.z);
    a = mix(a, b, shares.y);
  }
  return a;
}
vec3 hueAt(vec2 u) {
  vec3 c = texture(wholeHue, u).rgb;
  if (shares.x > 0.) c = mix(c, texture(closeHue, inBox(u, closeAt)).rgb, shares.x);
  if (shares.y > 0.) {
    vec3 b = texture(servedHue, inBox(u, servedAt)).rgb;
    if (shares.z > 0.) b = mix(b, texture(stolenHue, inBox(u, stolenAt)).rgb, shares.z);
    c = mix(c, b, shares.y);
  }
  return c * c * 2.6;
}
vec2 catAt(vec2 u) {
  vec2 from = (u - head.xy) * vec2(shape, 1);
  float turn = head.w * exp(-pow(dot(from, from) / (head.z * head.z), 2.));
  from = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * from;
  u = head.xy + from / vec2(shape, 1);
  lash = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 d = (u - eyes[i].xy) * vec2(shape, 1) / eyes[i].z;
    float rim = lid * 2.4 - 1.2 - .35 * d.x * d.x;
    if (lid > .1 && abs(d.x) < 1.15) lash = max(lash, smoothstep(.26, .10, abs(d.y - rim)));
    if (dot(d, d) < 1.7 && d.y < rim) u.y -= eyes[i].z * 2.3;
  }
  return u;
}
vec3 flames(vec2 u) {
  vec2 p = (u - wok.xy) * vec2(shape, 1) / wok.z;
  p.y = -p.y;
  if (fire < .02 || p.y < -.12 || p.y > 1.3 || abs(p.x) > .62) return vec3(0);
  float rise = time * 1.9;
  float sway = (noise(vec2(p.y * 2.2 - rise, 3.)) - .5) * .30 * max(0., p.y);
  float x = abs(p.x + sway);
  float curls = noise(vec2(p.x * 7., p.y * 4.2 - rise * 1.6)) * .6 + noise(vec2(p.x * 15. + 4., p.y * 8.5 - rise * 2.6)) * .4;
  float wide = .40 * sqrt(max(0., 1. - p.y / (.45 + .70 * fire))) * (1. - .30 * p.y);
  float body = 1. - x / max(.001, wide) + (curls - .52) * (.9 + 1.7 * max(0., p.y));
  float heat = smoothstep(0., .85, body) * smoothstep(-.10, .02, p.y + .16 * (1. - x * 2.4));
  heat *= 1. - .55 * smoothstep(.3, 1.1, p.y);
  return heat * smoothstep(.12, .75, fire) * (vec3(1.5, .34, .03) + vec3(1.5, 1.25, .30) * heat * heat + vec3(.7, .9, .75) * pow(heat, 7.));
}
vec3 laneAt(vec2 u) {
  shares = vec3(share(u, closeAt), state.x * share(u, servedAt), state.y * share(u, stolenAt));
  vec3 sum = vec3(0);
  for (int i = 0; i < ${lights}; i++) {
    if (light[i].x + light[i].y + light[i].z < .003) continue;
    float a = lit(u, i);
    vec2 d = (u - pool[i].xy) * vec2(shape, 1);
    float round = exp(-dot(d, d) / (pool[i].z * pool[i].z));
    sum += light[i].rgb * a * mix(1., round, light[i].a);
  }
  return sum * hueAt(u) + flames(u);
}
vec3 behindWords(vec3 c, float y) {
  c *= mix(.24, 1., smoothstep(.05, .27, y));
  return mix(min(c * .07, vec3(.03)), c, smoothstep(words - .02, words + .13, y));
}`;

/** The lane small and without detail, for the glow around bright things. */
export const smallFragment = (lights: number) => `#version 300 es
${lane(lights)}
uniform vec2 size;
out vec4 colour;
void main() {
  vec2 s = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
  vec2 u = view.xy + (s - .5) * view.zw;
  colour = vec4(sqrt(clamp(behindWords(laneAt(catAt(u)), s.y) / 5., 0., 1.)), 1);
}`;

export const blurFragment = `#version 300 es
precision highp float;
uniform sampler2D from;
uniform vec2 size, along;
out vec4 colour;
void main() {
  vec3 sum = vec3(0);
  float all = 0.;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-float(i * i) / 14.);
    vec3 c = texture(from, (gl_FragCoord.xy + along * float(i)) / size).rgb;
    sum += c * c * w;
    all += w;
  }
  colour = vec4(sqrt(sum / all), 1);
}`;

export const laneFragment = (lights: number) => `#version 300 es
${lane(lights)}
uniform sampler2D near, far;
uniform vec2 size;
uniform vec4 steam[2];
uniform vec3 ball;
out vec4 colour;
void main() {
  vec2 s = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 u = view.xy + (s / size - .5) * view.zw;
  vec2 cat = catAt(u);
  vec3 c = behindWords(laneAt(cat) * (1. - .85 * lash), s.y / size.y);
  vec2 g = gl_FragCoord.xy / size;
  vec3 close = texture(near, g).rgb, wide = texture(far, g).rgb;
  close *= close * 5.;
  wide *= wide * 5.;
  c += close * .13 + wide * .16;
  for (int i = 0; i < 2; i++) {
    float up = (steam[i].y - u.y) / steam[i].z;
    if (steam[i].w <= 0. || up <= 0. || up >= 1.) continue;
    float x = (u.x - steam[i].x) * shape - .012 * sin(up * 7. - time * 1.1 + float(i)) * up;
    float body = exp(-pow(x / (.010 + .036 * up), 2.));
    float curl = noise(vec2(x * 62. + float(i) * 9., up * 6. + time * .75)) * .65 + noise(vec2(x * 130., up * 13. + time * 1.3)) * .35;
    c += (wide * .8 + close * .16 + .006) * body * smoothstep(.28, .85, curl) * smoothstep(0., .12, up) * pow(1. - up, 1.3) * steam[i].w;
  }
  vec2 fromBall = (s - ball.xy) / ball.z;
  vec2 under = (fromBall - vec2(0, 1.02)) * vec2(.95, 4.2);
  c *= 1. - .82 * exp(-dot(under, under) * .9);
  vec2 floorGlow = (fromBall - vec2(0, 1.25)) * vec2(.40, 1.1);
  c += vec3(1., .03, .06) * .11 * exp(-dot(floorGlow, floorGlow));
  c *= 1.16;
  c = c * (1. + c * .10) / (1. + c * .72);
  c = mix(vec3(dot(c, vec3(.333))), c, 1.12);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  c = mix(c, c * c * (3. - 2. * c), .28);
  for (int i = 0; i < 2; i++) {
    vec2 d = (cat - eyes[i].xy) * vec2(shape, 1) / eyes[i].z;
    float open = exp(-pow(length(d), 4.));
    c += vec3(.72, .95, .5) * eyes[i].w * (open * .85 * smoothstep(.10, .30, abs(d.x)) + .13 * exp(-dot(d, d) * .14));
  }
  c = vec3(.0235, .0235, .0275) + c * .976;
  colour = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) / 150., 1);
}`;
