/** One triangle that covers the whole canvas. */
export const coverVertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.;
  gl_Position = vec4(p, 0, 1);
}`;

/** Adds the pictures of the lights, each with its own strength, colour and pool. */
const lane = (lights: number) => `
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray whole, part;
uniform sampler2D wholeHue, partHue;
uniform vec4 partAt, view;
uniform vec4 light[${lights}];
uniform vec4 pool[${lights}];
uniform vec4 wok;
uniform float served, shape, time;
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
vec3 laneAt(vec2 u) {
  vec2 inPart = (u - partAt.xy) / (partAt.zw - partAt.xy);
  vec2 edge = smoothstep(vec2(0), vec2(.03), inPart) * smoothstep(vec2(0), vec2(.03), 1. - inPart);
  float share = served * edge.x * edge.y;
  vec2 fromWok = (u - wok.xy + vec2(0, wok.z * .4)) * vec2(shape, 1) / wok.z;
  float fire = smoothstep(1., .35, length(fromWok * vec2(1.7, 1.)));
  vec3 sum = vec3(0), flames = vec3(0);
  for (int i = 0; i < ${lights}; i++) {
    if (light[i].x + light[i].y + light[i].z < .003) continue;
    vec2 at = u;
    if (i == int(wok.w)) {
      float up = clamp((wok.y - u.y) / wok.z, 0., 1.) * fire;
      at.x += (noise(vec2(u.x * 26., u.y * 34. + time * 7.)) - .5) * .034 * up / shape;
      at.y += (noise(vec2(u.x * 19. + 7., time * 5.)) - .5) * .05 * up;
    }
    float a = share < 1. ? bright(texture(whole, vec3(at, i)).r) : 0.;
    if (share > 0.) a = mix(a, bright(texture(part, vec3(clamp(inPart, 0., 1.), i)).r), share);
    vec2 d = (u - pool[i].xy) * vec2(shape, 1);
    float round = exp(-dot(d, d) / (pool[i].z * pool[i].z));
    if (i == int(wok.w)) {
      float still = share < 1. ? bright(texture(whole, vec3(u, i)).r) : 0.;
      if (share > 0.) still = mix(still, bright(texture(part, vec3(clamp(inPart, 0., 1.), i)).r), share);
      float heat = a * light[i].r * fire;
      float h = clamp(log(max(heat, 1.)) / 3.2, 0., 1.);
      vec3 tongue = vec3(1.5 + 1.6 * h, .30 + 1.35 * pow(h, 1.4), .03 + .5 * h * h * h);
      if (heat > 1.2) flames = tongue * min(1., light[i].r * 1.6);
      else sum += light[i].rgb * min(still, .6);
      continue;
    }
    sum += light[i].rgb * a * mix(1., round, light[i].a);
  }
  vec3 hue = share < 1. ? pow(texture(wholeHue, u).rgb, vec3(2.)) * 2.6 : vec3(0);
  if (share > 0.) hue = mix(hue, pow(texture(partHue, clamp(inPart, 0., 1.)).rgb, vec3(2.)) * 2.6, share);
  return (sum * hue + flames) * mix(.26, 1., pow(clamp((u.y - .09) / .16, 0., 1.), 1.5));
}`;

/** The lane small and without detail, for the glow around bright things. */
export const smallFragment = (lights: number) => `#version 300 es
${lane(lights)}
uniform vec2 size;
out vec4 colour;
void main() {
  vec2 u = view.xy + (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size - .5) * view.zw;
  colour = vec4(sqrt(clamp(laneAt(u) / 5., 0., 1.)), 1);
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
uniform vec4 steam[3];
uniform vec4 eyes[2];
uniform vec3 ball;
out vec4 colour;
void main() {
  vec2 s = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 u = view.xy + (s / size - .5) * view.zw;
  vec3 c = laneAt(u);
  vec2 g = gl_FragCoord.xy / size;
  vec3 close = texture(near, g).rgb, wide = texture(far, g).rgb;
  close *= close * 5.;
  wide *= wide * 5.;
  c += close * .13 + wide * .16;
  for (int i = 0; i < 3; i++) {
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
    vec2 d = (u - eyes[i].xy) * vec2(shape, 1) / eyes[i].z;
    float open = exp(-pow(length(d), 4.));
    c += vec3(.72, .95, .5) * eyes[i].w * (open * .85 * smoothstep(.10, .30, abs(d.x)) + .13 * exp(-dot(d, d) * .14));
  }
  c = vec3(.0235, .0235, .0275) + c * .976;
  colour = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) / 150., 1);
}`;
