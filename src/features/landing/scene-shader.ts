export const SCENE = `
precision highp float;
uniform vec2 size;
uniform float back, front, power, time, spin;
uniform vec3 glow, base;
uniform vec4 view;
uniform sampler2D art;
const float PI = 3.14159265;
float grain(vec2 p) {
  p += 5.588238 * mod(time, 64.);
  return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
}
vec3 linear(vec3 c) { return c * c; }
float meet(vec3 o, vec3 d, float a, out vec2 uv) {
  vec3 ax = vec3(cos(a), 0., sin(a)), n = vec3(-ax.z, 0., ax.x);
  float k = dot(d, n);
  uv = vec2(-1.);
  if (abs(k) < 1e-5) return 1e5;
  float t = -dot(o, n) / k;
  if (t < 1e-3) return 1e5;
  vec3 p = o + d * t;
  uv = vec2(dot(p, ax), p.y);
  if (uv.x < 0. || uv.x > 2. || uv.y < 0. || uv.y > 2.) return 1e5;
  return t;
}
vec3 lamp(float i, float n, float j) {
  float r = sqrt((i + .5) / n) * .9, a = i * 2.39996 + j * 6.2832;
  vec2 q = vec2(1.) + r * vec2(cos(a), sin(a));
  vec3 ax = vec3(cos(back), 0., sin(back));
  return ax * q.x + vec3(-ax.z, 0., ax.x) * .03 + vec3(0., q.y, 0.);
}
float lightAt(vec3 p, vec3 n, float samples, float j) {
  vec3 ahead = vec3(-sin(back), 0., cos(back));
  float s = 0.;
  vec2 u;
  for (int i = 0; i < 18; i++) {
    if (float(i) >= samples) break;
    vec3 l = lamp(float(i), samples, j) - p;
    float d2 = dot(l, l);
    vec3 w = l / sqrt(d2);
    float c = max(dot(n, w), 0.) * max(dot(ahead, -w), 0.);
    if (c <= 0.) continue;
    float t = meet(p + n * .004, w, front, u);
    if (t * t < d2) continue;
    s += c / (d2 + .03);
  }
  return s / samples * 2.54;
}
vec3 record(vec2 uv) {
  vec2 q = uv - 1.;
  float r = length(q), a = atan(q.y, q.x) - spin;
  if (r > .9) return vec3(-1.);
  if (r < .028) return vec3(0.);
  if (r < .31) {
    vec2 c = vec2(cos(a), sin(a)) * r / .31;
    return linear(texture2D(art, vec2(.5 + .36 * c.x, .5 - .36 * c.y)).rgb) * 1.05;
  }
  float groove = .70 + .30 * sin(r * 210.) * sin(r * 37. + .6);
  float gap = smoothstep(.0, .006, abs(r - .47)) * smoothstep(.0, .006, abs(r - .64)) *
              smoothstep(.0, .006, abs(r - .78));
  float edge = smoothstep(.9, .885, r) * smoothstep(.31, .335, r);
  vec3 hot = mix(glow, vec3(1.), .34);
  float sheen = .62 + .38 * pow(abs(cos(a + spin - 1.1)), 6.);
  return mix(glow * .8, hot, smoothstep(.9, .3, r)) * groove * mix(.12, 1., gap) *
         mix(.2, 1., edge) * sheen * 2.2;
}
vec3 key(vec3 p, vec3 n) {
  vec3 l = normalize(vec3(-2.6, 3.6, 6.) - p);
  return vec3(.30, .31, .35) * max(dot(n, l), 0.);
}
vec3 shade(vec3 o, vec3 d, float samples, float j, out float t) {
  vec2 a, b;
  float tb = meet(o, d, back, a), tf = meet(o, d, front, b);
  t = min(tb, tf);
  if (t > 9e4) return vec3(0.);
  vec3 p = o + d * t;
  if (tf < tb) {
    vec3 n = vec3(-sin(front), 0., cos(front));
    bool outer = dot(d, n) < 0.;
    vec3 tex = linear(texture2D(art, vec2(b.x * .5, 1. - b.y * .5)).rgb);
    if (outer) {
      float sp = smoothstep(0., .035, b.x) * .35 + .65;
      float rim = smoothstep(1.985, 2., b.x);
      return tex * (key(p, n) * 2.1 + .02) * sp + glow * rim * power * .9;
    }
    float l = lightAt(p, -n, samples, j);
    return (mix(tex, vec3(dot(tex, vec3(.33))), .3) * .75 + .08) * glow * l * power * 1.3;
  }
  vec3 n = vec3(-sin(back), 0., cos(back));
  vec3 r = record(a);
  if (r.x >= 0. && dot(d, n) < 0.) return r * power;
  if (dot(d, n) > 0.) return vec3(.01);
  float e = length(a - 1.) - .9;
  return glow * (.10 + .55 * exp(-e * 9.)) * power * .55;
}
void main() {
  vec2 spot = gl_FragCoord.xy + vec2(fract(time * .7549), fract(time * .5698)) - .5;
  vec2 q = (spot - .5 * size) / size.y;
  q = (q - view.xy) * view.z;
  float j = grain(gl_FragCoord.xy);
  float j2 = grain(gl_FragCoord.yx + 37.);
  vec3 eye = vec3(1.75, 1.35, 7.4), aim = vec3(.92, .92, .35);
  vec3 f = normalize(aim - eye), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f);
  vec3 d = normalize(f * 2.35 + r * q.x * 1.9 + u * q.y * 1.9);
  float t;
  vec3 c = shade(eye, d, 14., j, t);
  float floorAt = d.y < 0. ? -eye.y / d.y : 1e5;
  if (floorAt < t) {
    t = floorAt;
    vec3 p = eye + d * floorAt;
    vec3 n = vec3(0., 1., 0.);
    float l = lightAt(p, n, 18., j);
    vec3 floorLight = glow * l * power * .62;
    vec3 rd = reflect(d, n);
    float rough = .05;
    rd = normalize(rd + rough * (vec3(j, j2, fract(j + j2)) - .5));
    float tr;
    vec3 mirrored = shade(p + n * .002, rd, 4., j2, tr);
    float fr = .10 + .55 * pow(1. - max(dot(-d, n), 0.), 4.);
    float far = exp(-tr * .55);
    c = floorLight + (tr < 9e4 ? mirrored * fr * (.35 + .65 * far) : vec3(0.)) + vec3(.0011);
    float contact = min(1., .25 + length(max(abs(p.xz - vec2(1., -.1)) - vec2(1., .02), 0.)) * 3.);
    c *= mix(contact, 1., min(1., l * 3.));
  }
  if (floorAt <= t && t < 9e4) c *= smoothstep(15., 8.5, t);
  float end = min(t, 10.5);
  float fog = 0.;
  vec3 ahead = vec3(-sin(back), 0., cos(back));
  vec2 h;
  for (int i = 0; i < 12; i++) {
    float s = mix(3.6, end, (float(i) + j) / 12.);
    if (s > end) break;
    vec3 p = eye + d * s;
    if (p.y < 0.) break;
    vec3 lp = lamp(mod(float(i) * 5. + floor(j2 * 7.), 12.), 12., j2);
    vec3 l = lp - p;
    float d2 = dot(l, l);
    vec3 w = l / sqrt(d2);
    float facing = max(dot(ahead, -w), 0.);
    if (facing <= 0.) continue;
    float blocked = meet(p, w, front, h);
    if (blocked * blocked < d2) continue;
    fog += facing / (d2 + .25);
  }
  fog *= max(end - 3.6, 0.) / 12.;
  c += glow * fog * power * .115 * exp(-.35 * length(q - vec2(.1, 0.)));
  c = 1. - exp(-c * 1.75);
  c = sqrt(max(c, 0.));
  vec2 e = spot / size;
  c = base + c * smoothstep(0., view.w, e.y) * (1. - base);
  c += (j - .5) / 110.;
  gl_FragColor = vec4(c, 1.);
}
`;
