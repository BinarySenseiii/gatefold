import type { Glow } from '@/ui/glow';
import { SCENE } from './scene-shader';

const CORNER = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const UNIFORMS = [
  'size',
  'back',
  'front',
  'power',
  'time',
  'spin',
  'glow',
  'base',
  'view',
] as const;
const BACK = -0.1;
const ROOM = [0.055, 0.051, 0.071] as const;
const TEXTURE = 512;
const NARROW = 760;
const SHUT = 1;
const AJAR = 47;
const OPEN = 112;

export type Scene = {
  give: (at: number, picture: HTMLImageElement, glow: Glow) => void;
  show: (at: number) => void;
  open: (open: boolean) => void;
  lean: (share: number | null) => void;
  stop: () => void;
};

type Sleeve = { texture: WebGLTexture; light: [number, number, number] };

function lamp(glow: Glow): [number, number, number] {
  const parts = [1, 3, 5].map((at) => parseInt(glow.bright.slice(at, at + 2), 16) / 255);
  const grey = Math.min(...parts) * 0.6;
  const most = Math.max(...parts) - grey;
  return parts.map((part) => ((part - grey) / most) ** 2) as [number, number, number];
}

function build(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, CORNER],
    [gl.FRAGMENT_SHADER, SCENE],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

export function lightTheScene(
  canvas: HTMLCanvasElement,
  { calm, onDrawn }: { calm: boolean; onDrawn: () => void },
): Scene | null {
  const gl = canvas.getContext('webgl', {
    preserveDrawingBuffer: true,
    alpha: false,
    antialias: false,
  });
  const program = gl && build(gl);
  if (!gl || !program) return null;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  const uniform = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

  const sleeves: (Sleeve | undefined)[] = [];
  let [wanted, shown, open] = [0, 0, false];
  let pointer: number | null = null;
  let [angle, spin, frame, last, request] = [46, 0.6, 0, 0, 0];
  let [share, pace, counted] = [0.7, 16, 0];
  let [weak, sharp, told] = [false, false, false];

  function keepUp(gone: number) {
    pace += (gone - pace) * 0.08;
    if (++counted <= 45) return;
    counted = 0;
    if (pace > 34 && share <= 0.36) weak = true;
    else if (pace > 34) share *= 0.82;
    else if (pace < 19 && share < 1) share = Math.min(1, share * 1.12);
  }

  function draw(now: number, gone: number) {
    const step = Math.min(gone, 60) / 1000;
    const turning = shown !== wanted;
    const resting = pointer === null;
    const reach = resting
      ? AJAR + (calm || weak ? 0 : Math.sin(now * 0.0006) * 5)
      : 34 + pointer! * 46;
    const aim = turning ? SHUT : open ? OPEN : reach;
    angle += (aim - angle) * (calm ? 1 : 1 - Math.exp(-step * (turning ? 6.5 : 2.8)));
    if (turning && angle < 3 && sleeves[wanted]) shown = wanted;
    const sleeve = sleeves[shown];
    if (!sleeve) return;

    const settled = (weak || calm) && !turning && Math.abs(aim - angle) < 0.25;
    if (settled && frame > 22 && sharp) return;
    spin += calm || weak ? 0 : step * (open ? 1.5 : 0.4);
    keepUp(gone);

    const narrow = canvas.clientWidth < NARROW;
    const scale = settled ? 1 : share * (narrow ? 1.5 : 1);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    sharp = settled;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl!.viewport(0, 0, width, height);
      frame = 0;
    }
    const pulse = open && !calm && !weak ? Math.sin(now * 0.0052) * 0.05 : 0;
    const view: [number, number, number, number] = narrow
      ? [-0.035, 0.17, 0.98, 0.42]
      : [Math.min(0.26, (width / height) * 0.15), -0.02, 0.62, 0.3];

    gl!.blendColor(0, 0, 0, Math.max(settled || calm ? 0.03 : 0.34, 1 / (frame + 1)));
    gl!.bindTexture(gl!.TEXTURE_2D, sleeve.texture);
    gl!.uniform2f(uniform.size, width, height);
    gl!.uniform1f(uniform.back, BACK);
    gl!.uniform1f(uniform.front, BACK + (angle * Math.PI) / 180);
    gl!.uniform1f(uniform.power, Math.min(1, 0.35 + angle / 60) + pulse);
    gl!.uniform1f(uniform.time, frame % 64);
    gl!.uniform1f(uniform.spin, spin);
    gl!.uniform3f(uniform.glow, ...sleeve.light);
    gl!.uniform3f(uniform.base, ...ROOM);
    gl!.uniform4f(uniform.view, ...view);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    frame += 1;
    if (!told && frame > 3) {
      told = true;
      onDrawn();
    }
  }

  function loop(now: number) {
    request = requestAnimationFrame(loop);
    const { bottom, top } = canvas.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) {
      last = 0;
      return;
    }
    draw(now, last ? now - last : 16);
    last = now;
  }
  request = requestAnimationFrame(loop);

  return {
    give(at, picture, glow) {
      const square = document.createElement('canvas');
      square.width = square.height = TEXTURE;
      square.getContext('2d')!.drawImage(picture, 0, 0, TEXTURE, TEXTURE);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, square);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      sleeves[at] = { texture, light: lamp(glow) };
    },
    show: (at) => void (wanted = at),
    open: (next) => void (open = next),
    lean: (next) => void (pointer = next),
    stop: () => cancelAnimationFrame(request),
  };
}
