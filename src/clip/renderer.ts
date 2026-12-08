import type { ClipButton } from '../wearable/types'

export type ClipLight = 'idle' | 'help' | 'coming'
export interface ClipAppearance { light: ClipLight; lowBattery: boolean; dark: boolean }

const buttons: Record<string, ClipButton> = {
  halo: 'talk', button_talk: 'talk', talk_setting: 'talk',
  button_help: 'help', help_setting: 'help', button_yes: 'yes', yes_setting: 'yes',
}
const colours: Record<string, number> = {
  body: 0xece5d3, sim_tray: 0xe2dac6, button_help: 0xaa5034, button_talk: 0x1f4f3d,
  button_yes: 0x172550, halo: 0xfff1d6, status_led: 0x5bd98a, torch_lens: 0xf4f1ea, light_sensor: 0x3a3532,
}

// Each key is a spring. Pressing drives it down quickly until it bottoms out on the dome switch (a hard stop, so it
// feels like a click); letting go springs it back with a slight rebound. Help and Yes travel 1.4 mm and settle
// just below the rim of their gold settings. Talk's dished face is only 0.8 mm above the body at its centre, so it
// travels 0.7 mm; it already sits deep inside its raised setting.
const TRAVEL: Record<ClipButton, number> = { talk: .0007, help: .0014, yes: .0014 }
// The light ring (halo) sits under the Talk key's dished face, so it travels with the key or would show through.
const keys: Record<string, ClipButton> = { button_talk: 'talk', halo: 'talk', button_help: 'help', button_yes: 'yes' }
const DOWN = { stiffness: 2600, damping: .92 }
const UP = { stiffness: 560, damping: .5 }
const MIN_HOLD_MS = 85
// What is printed on each key (Help, Talk, Yes: the names on the deck's clip slide, never "SOS"), sized in
// millimetres on the key's face. y is where the word sits, from the top of
// the key (0) to its bottom (1): the triangle's word sits low, in its wide part.
const LABELS: Record<string, { text: string; size: number; y: number }> = {
  button_talk: { text: 'Talk', size: 5.4, y: .5 },
  button_help: { text: 'Help', size: 4.2, y: .66 },
  button_yes: { text: 'Yes', size: 5, y: .5 },
}
const LABEL_FONT = '"Atkinson Hyperlegible Next Variable", system-ui, sans-serif'

interface Spring { x: number; v: number; target: number; downAt: number; release?: number }

interface Accessor { bufferView: number; count: number; byteOffset?: number; min?: number[]; max?: number[] }
interface ClipFile {
  nodes: { name: string; mesh: number }[]
  meshes: { primitives: { attributes: { POSITION: number }; indices: number }[] }[]
  accessors: Accessor[]
  bufferViews: { byteOffset: number }[]
}

// Shruti's CAD export contains 16 named triangle meshes, with positions and uint32 indices.
export function createClipRenderer(canvas: HTMLCanvasElement, file: ArrayBuffer) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) throw new Error('WebGL unavailable')
  const view = new DataView(file)
  const jsonLength = view.getUint32(12, true)
  const model: ClipFile = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, jsonLength)))
  const binary = 28 + jsonLength
  const offset = (a: Accessor) => binary + model.bufferViews[a.bufferView].byteOffset + (a.byteOffset ?? 0)
  const program = gl.createProgram()!
  function shader(kind: number, source: string) {
    const shader = gl!.createShader(kind)!
    gl!.shaderSource(shader, '#version 300 es\n' + source)
    gl!.compileShader(shader)
    gl!.attachShader(program, shader)
    gl!.deleteShader(shader)
  }
  shader(gl.VERTEX_SHADER, `
    layout(location=0) in vec3 position;
    uniform vec2 angles, fit;
    uniform float sink, squeeze;
    uniform vec2 pivot;
    out vec3 surface, local;
    void main() {
      local = position;
      // A key going down also shrinks a touch about its own centre, so the press reads even seen head-on.
      vec3 p = vec3(pivot + (position.xy - pivot)*squeeze, position.z) - vec3(0., .003, .003 + sink);
      vec2 c = cos(angles), s = sin(angles);
      vec3 q = vec3(c.x*p.x+s.x*p.z, p.y, -s.x*p.x+c.x*p.z);
      surface = vec3(q.x, c.y*q.y-s.y*q.z, s.y*q.y+c.y*q.z);
      gl_Position = vec4(surface.xy*fit, -surface.z*9., 1.);
    }`)
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    in vec3 surface, local;
    uniform vec3 colour;
    uniform bool picking, labelled;
    uniform float shade, labelTop;
    uniform vec4 labelBox;
    uniform sampler2D label;
    out vec4 pixel;
    void main() {
      vec3 n = normalize(cross(dFdx(surface), dFdy(surface)));
      vec3 base = colour;
      // The word is printed on the key's top face only, which faces forward even where it is dished (Talk), not
      // down its steep sides; and it moves with the key.
      vec3 m = normalize(cross(dFdx(local), dFdy(local)));
      if (labelled && !picking && local.z > labelTop && abs(m.z) > .8) {
        vec4 ink = texture(label, (local.xy - labelBox.xy) / labelBox.zw);
        base = mix(base, ink.rgb, ink.a);
      }
      float diffuse = max(dot(n, normalize(vec3(-.4,.65,1.))), 0.);
      float shine = pow(max(dot(n, normalize(vec3(-.25,.35,1.))), 0.), 30.);
      pixel = vec4(picking ? colour : (base*(.62+.44*diffuse)+.12*shine)*shade, 1.);
    }`)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Clip shader failed')
  gl.useProgram(program)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const angles = uniform('angles'), fit = uniform('fit'), tint = uniform('colour'), picking = uniform('picking')
  const sink = uniform('sink'), shade = uniform('shade'), squeeze = uniform('squeeze'), pivot = uniform('pivot')
  const labelled = uniform('labelled'), labelTop = uniform('labelTop'), labelBox = uniform('labelBox')
  gl.uniform1i(uniform('label'), 0)
  const parts = model.nodes.map(node => {
    const prim = model.meshes[node.mesh].primitives[0]
    const pos = model.accessors[prim.attributes.POSITION], idx = model.accessors[prim.indices]
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const vertices = gl.createBuffer(), indices = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(file, offset(pos), pos.count * 3), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(file, offset(idx), idx.count), gl.STATIC_DRAW)
    const min = pos.min ?? [0, 0, 0], max = pos.max ?? [0, 0, 0]
    const centre = [(min[0]+max[0])/2, (min[1]+max[1])/2]
    return { name: node.name, count: idx.count, vao, vertices, indices, centre, min, max, label: null as WebGLTexture | null }
  })
  // Each label is drawn once into a texture the shape of its key, so the word is never stretched.
  function printLabels() {
    for (const part of parts) {
      const spec = LABELS[part.name]
      if (!spec) continue
      const w = part.max[0] - part.min[0], h = part.max[1] - part.min[1]
      const px = 640 / Math.max(w, h)
      const art = document.createElement('canvas')
      art.width = Math.round(w * px); art.height = Math.round(h * px)
      const c = art.getContext('2d')!
      c.font = `800 ${spec.size / 1000 * px}px ${LABEL_FONT}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#fbf6ec'
      c.fillText(spec.text, art.width / 2, art.height * spec.y)
      part.label ??= gl!.createTexture()
      gl!.bindTexture(gl!.TEXTURE_2D, part.label)
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true)
      gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, art)
      gl!.generateMipmap(gl!.TEXTURE_2D)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
    }
  }
  let disposed = false
  printLabels()
  // Print again once the app's font has arrived, in case the first print used a fallback.
  void document.fonts?.load(`800 40px ${LABEL_FONT}`).then(() => { if (!disposed) { printLabels(); draw() } }).catch(() => {})
  gl.enable(gl.DEPTH_TEST)
  gl.disable(gl.DITHER)
  let yaw = -.25, pitch = .09
  let appearance: ClipAppearance = { light: 'idle', lowBattery: false, dark: false }
  const springs: Record<ClipButton, Spring> = {
    talk: { x: 0, v: 0, target: 0, downAt: 0 }, help: { x: 0, v: 0, target: 0, downAt: 0 }, yes: { x: 0, v: 0, target: 0, downAt: 0 },
  }
  // When the front is turned away, a press also swings the clip round so the key can be seen going down.
  let turn: { yaw: number; pitch: number } | null = null
  let frame = 0, last = 0
  function animate(now: number) {
    const dt = Math.min((now - (last || now)) / 1000, 1 / 30)
    last = now
    let busy = false
    for (const s of Object.values(springs)) {
      const { stiffness, damping } = s.target ? DOWN : UP
      // Small fixed steps keep the stiff "down" spring stable at any frame rate.
      for (let left = dt; left > 0; left -= 1 / 480) {
        const h = Math.min(left, 1 / 480)
        s.v += (stiffness * (s.target - s.x) - 2 * damping * Math.sqrt(stiffness) * s.v) * h
        s.x += s.v * h
        if (s.x >= 1) { s.x = 1; s.v = Math.min(s.v, 0) }
      }
      if (Math.abs(s.x - s.target) < .002 && Math.abs(s.v) < .02) { s.x = s.target; s.v = 0 } else busy = true
    }
    if (turn) {
      const k = 1 - Math.exp(-dt * 14)
      yaw += (turn.yaw - yaw) * k
      pitch += (turn.pitch - pitch) * k
      if (Math.abs(turn.yaw - yaw) < .002 && Math.abs(turn.pitch - pitch) < .002) { yaw = turn.yaw; pitch = turn.pitch; turn = null } else busy = true
    }
    draw()
    frame = busy ? requestAnimationFrame(animate) : 0
    if (!busy) last = 0
  }
  function wake() { if (!frame) frame = requestAnimationFrame(animate) }
  function hold(button: ClipButton, down: boolean) {
    const s = springs[button]
    clearTimeout(s.release)
    if (down) {
      s.target = 1
      s.downAt = performance.now()
      if (Math.cos(yaw) * Math.cos(pitch) < .45) turn = { yaw: Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI, pitch: 0 }
    } else {
      // A very quick tap still travels all the way down before it comes back up.
      const wait = MIN_HOLD_MS - (performance.now() - s.downAt)
      if (wait > 0 && s.target) { s.release = window.setTimeout(() => { s.target = 0; wake() }, wait); return }
      s.target = 0
    }
    wake()
  }
  function draw(select = false) {
    const {width, height} = canvas.getBoundingClientRect()
    if (!width || !height) return
    const ratio = Math.min(devicePixelRatio, 2)
    const w = Math.round(width*ratio), h = Math.round(height*ratio)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl!.viewport(0, 0, w, h)
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
    gl!.uniform2f(angles, yaw, pitch)
    const scale = Math.min(19.2, 26 * w / h)
    gl!.uniform2f(fit, scale*h/w, scale)
    gl!.uniform1i(picking, Number(select))
    parts.forEach(({name, count, vao, centre, max, min, label}, i) => {
      gl!.uniform1i(labelled, Number(!!label))
      if (label) {
        gl!.activeTexture(gl!.TEXTURE0)
        gl!.bindTexture(gl!.TEXTURE_2D, label)
        gl!.uniform4f(labelBox, min[0], min[1], max[0] - min[0], max[1] - min[1])
        gl!.uniform1f(labelTop, min[2] + .0012)
      }
      const depth = keys[name] ? springs[keys[name]].x : 0
      gl!.uniform1f(sink, keys[name] ? depth * TRAVEL[keys[name]] : 0)
      gl!.uniform1f(squeeze, 1 - .03 * depth)
      gl!.uniform2f(pivot, centre[0], centre[1])
      // The key drops into the shadow of its well as it goes down.
      gl!.uniform1f(shade, 1 - .2 * Math.max(depth, 0))
      let colour = colours[name] ?? 0xc8b27c
      if (name === 'halo' && appearance.light !== 'idle') colour = appearance.light === 'help' ? 0xff442b : 0x32d875
      if (name === 'status_led' && appearance.lowBattery) colour = 0xffa31a
      if (appearance.dark && (name === 'body' || name === 'sim_tray')) colour = 0x343038
      if (select) colour = i+1
      gl!.uniform3f(tint, (colour >> 16)/255, ((colour >> 8)&255)/255, (colour&255)/255)
      gl!.bindVertexArray(vao)
      gl!.drawElements(gl!.TRIANGLES, count, gl!.UNSIGNED_INT, 0)
    })
  }
  const observer = new ResizeObserver(() => draw())
  observer.observe(canvas)
  draw()
  return {
    setAppearance(next: ClipAppearance) { appearance = next; draw() },
    hold,
    /** A full press and release, for a key pressed from the keyboard or from the app. */
    tap(button: ClipButton) { hold(button, true); hold(button, false) },
    rotate(dx: number, dy: number) { turn = null; yaw += dx*.012; pitch = Math.max(-1.55, Math.min(1.55, pitch+dy*.012)); draw() },
    face(angle: number) { yaw = angle; pitch = 0; draw() },
    pick(x: number, y: number) {
      const rect = canvas.getBoundingClientRect()
      draw(true)
      const pixel = new Uint8Array(4)
      gl.readPixels(Math.floor((x-rect.left)/rect.width*canvas.width), canvas.height-1-Math.floor((y-rect.top)/rect.height*canvas.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      draw()
      return buttons[parts[pixel[2]-1]?.name]
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      for (const s of Object.values(springs)) clearTimeout(s.release)
      observer.disconnect()
      for (const p of parts) { gl.deleteVertexArray(p.vao); gl.deleteBuffer(p.vertices); gl.deleteBuffer(p.indices); gl.deleteTexture(p.label) }
      gl.deleteProgram(program)
    },
  }
}
