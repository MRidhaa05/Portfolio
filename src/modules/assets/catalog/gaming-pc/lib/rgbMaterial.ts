import * as THREE from "three";

/** Times a second the colours travel once round the rings. */
export const FLOW = 0.12;

/** Where the board's lights are (metres, PC space): the cooler's ring and the four memory light bars. */
const COOLER = { y: 0.3429, z: 0.0966, ring: 0.029, front: -0.0374 } as const;
const MEMORY = { y: [0.2816, 0.4091], z: [0.0166, 0.0454], top: -0.0445 } as const;

const vertexShader = /* glsl */ `
  attribute float part;
  attribute float shade;
  uniform float uTurn;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vView;
  varying vec2 vUv;
  varying float vPart;
  varying float vShade;
  void main() {
    vec3 p = position;
    if (part < 1.5) {
      // Each fan starts from its own angle, so they aren't in step.
      float a = uTurn + dot(instanceMatrix[3].xyz, vec3(31.0, 47.0, 13.0));
      p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy;
    }
    vAt = p;
    vFacing = normal;
    vUv = uv;
    vPart = part;
    vShade = shade;
    mat4 world = modelMatrix * instanceMatrix;
    vec4 at = world * vec4(p, 1.0);
    vView = transpose(mat3(world)) * (cameraPosition - at.xyz);
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;

/*
 * Everything inside the case that glows, or is lit by what glows. One shader for all of it, so
 * the lights stay in step and the room compiles one program:
 *   0 fan blade, 1 fan hub, 2 light ring   (the rainbow belongs to the housing: blades sweep through it)
 *   3 memory light bar   uv.x = how far along the stick
 *   4 the cooler's glass   shade = distance from its middle, texture = its logo
 *   5 a surface   texture = its colour, shade = how shiny; lit by the room, the cooler and the memory
 */
const fragmentShader = /* glsl */ `
  uniform sampler2D uPicture;
  uniform float uHue;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vView;
  varying vec2 vUv;
  varying float vPart;
  varying float vShade;

  const vec2 COOLER = vec2(${COOLER.y}, ${COOLER.z});

  vec3 rainbow(float hue) {
    vec3 c = clamp(abs(mod(hue * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    return c * c;
  }
  float around(vec2 v) { return atan(v.y, v.x) / 6.2831853 + uHue; }
  vec3 memoryLight(float along) { return rainbow(along * 0.6 + uHue); }
  float band(float x, float middle, float width) { return exp(-pow((x - middle) / width, 2.0)); }

  vec3 glass() {
    vec2 from = vAt.yz - COOLER;
    vec3 light = rainbow(around(from));
    // The ring, and its reflections going deeper and deeper into the glass.
    float leds = 0.7 + 0.3 * cos(around(from) * 6.2831853 * 28.0 - uHue * 6.2831853 * 28.0);
    vec3 color = mix(light, vec3(1.0), 0.25) * smoothstep(0.83, 0.855, vShade) * smoothstep(0.985, 0.96, vShade);
    color += light * (band(vShade, 0.755, 0.014) * 0.5 + band(vShade, 0.675, 0.011) * 0.22 + band(vShade, 0.61, 0.009) * 0.1) * leds;
    color += light * 0.16 * pow(vShade, 5.0);
    color += texture2D(uPicture, vUv).rgb * 0.85;
    // The room's light sliding over the glass.
    vec3 bounce = reflect(-normalize(vView), vec3(1.0, 0.0, 0.0));
    return color + vec3(0.05) * smoothstep(0.25, 0.6, bounce.y + bounce.z * 0.6);
  }

  vec3 surface() {
    vec3 colour = texture2D(uPicture, vUv).rgb;
    vec3 view = normalize(vView);
    vec3 facing = normalize(vFacing);
    if (dot(facing, view) < 0.0) facing = -facing;
    vec3 bounce = reflect(-view, facing);

    // The room, through the glass: from the front and above.
    vec3 room = normalize(vec3(0.72, 0.6, -0.35));
    vec3 light = vec3(0.62) + vec3(1.25) * max(dot(facing, room), 0.0);
    vec3 shine = vec3(0.32) * pow(max(dot(bounce, room), 0.0), 14.0);

    // The nearest point of the cooler's ring.
    vec2 from = vAt.yz - COOLER;
    vec3 to = vec3(${COOLER.front}, COOLER + normalize(from + 1e-5) * ${COOLER.ring}) - vAt;
    float near = 0.0011 / (dot(to, to) + 0.0003);
    vec3 glow = rainbow(around(from)) * near;
    light += glow * (0.25 + max(dot(facing, normalize(to)), 0.0)) * 2.2;
    shine += glow * pow(max(dot(bounce, normalize(to)), 0.0), 6.0) * 0.16;

    // The nearest point of the memory's light bars.
    vec3 bar = vec3(${MEMORY.top}, clamp(vAt.y, ${MEMORY.y[0]}, ${MEMORY.y[1]}), clamp(vAt.z, ${MEMORY.z[0]}, ${MEMORY.z[1]}));
    to = bar - vAt;
    near = 0.0009 / (dot(to, to) + 0.0003);
    glow = memoryLight((bar.y - ${MEMORY.y[0]}) / ${(MEMORY.y[1] - MEMORY.y[0]).toFixed(4)}) * near;
    light += glow * (0.25 + max(dot(facing, normalize(to + 1e-5)), 0.0)) * 2.0;
    shine += glow * pow(max(dot(bounce, normalize(to + 1e-5)), 0.0), 6.0) * 0.12;

    return colour * light + shine * vShade * (0.25 + colour);
  }

  void main() {
    vec3 color;
    if (vPart < 2.5) {
      vec3 light = rainbow(atan(vAt.y, vAt.x) / 6.2831853 + uHue);
      color = vPart > 1.5 ? mix(light, vec3(1.0), 0.12) : mix(light, vec3(1.0), 0.1) * vShade * 0.85;
      if (vPart > 0.5 && vPart < 1.5) color = vec3(0.012) * vShade;
    } else if (vPart < 3.5) {
      float leds = 0.86 + 0.14 * cos(vUv.x * 6.2831853 * 10.0);
      color = mix(memoryLight(vUv.x), vec3(1.0), 0.1 * vShade * vShade) * vShade * leds;
    } else {
      color = vPart < 4.5 ? glass() : surface();
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The PC's lights, and what they light. `picture` = the texture for the cooler's glass and the surfaces. */
export function createRgbMaterial(picture: THREE.Texture | null = null) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { uTurn: { value: 0 }, uHue: { value: 0 }, uPicture: { value: picture } },
  });
}
