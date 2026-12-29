import * as THREE from 'three'
import { PALETTE } from '../../config/briefing'

// A band-limited wave field in object space. Evaluating its analytic gradient
// keeps reflections smooth even with a modest mesh. The land and depth pass
// sample the very same radial field, including during a partially revealed frame.
export const surfaceGLSL = /* glsl */ `
  uniform float uTime;
  uniform float uAmplitude;
  uniform vec2 uPointer;
  vec3 surface(vec3 p, out vec3 normalOut) {
    vec3 n = normalize(p);
    normalOut = n;
    if (uAmplitude <= 0.) return p;
    mat3 waves = mat3(2.2, -1.4, 3.1, 3.5, 2.1, -1.9, -1.2, 3.4, 2.4);
    vec3 phase = n * waves + vec3(2.7, -3.1, 2.2) * uTime + vec3(uPointer * .45, 1.4);
    vec3 weights = vec3(.48, .4, .32);
    vec3 fine = vec3(-4.2, 5.1, 3.2);
    float f = dot(n,fine) - 3.4*uTime;
    float r = 1. + uAmplitude * (dot(weights, sin(phase)) + .12*sin(f));
    vec3 grad = uAmplitude * (waves * (weights * cos(phase)) + .12*fine*cos(f));
    normalOut = normalize(n*r - (grad - n*dot(n,grad)));
    return p*r;
  }
`

export function makeLiquid() {
  const shared = {
    uTime: { value: 0 },
    uAmplitude: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
  }
  const uniforms = {
    ...shared,
    uVisibility: { value: 0 },
    uReveal: { value: 0 },
    uKey: { value: new THREE.Vector3(-0.72, 0.65, 0.26).normalize() },
    uInk: { value: new THREE.Color(PALETTE.polarNight).convertLinearToSRGB() },
    uSnow: { value: new THREE.Color(PALETTE.snowWhite).convertLinearToSRGB() },
  }
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms,
    vertexShader: /* glsl */ `
      ${surfaceGLSL}
      varying vec3 vLocal;
      varying vec3 vEye;
      varying vec3 vRadial;
      void main(){
        vec3 norm;
        vec3 p=surface(position,norm);
        vec4 view=modelViewMatrix*vec4(p,1.);
        vEye=-view.xyz;
        vLocal=position;
        vRadial=normalMatrix*position;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader: /* glsl */ `
      ${surfaceGLSL}
      uniform mat3 normalMatrix;
      uniform vec3 uInk, uSnow, uKey;
      uniform float uVisibility, uReveal;
      varying vec3 vLocal;
      varying vec3 vEye;
      varying vec3 vRadial;

      // A long diffused studio strip, with a sharp edge inside its penumbra.
      float strip(vec3 ray,vec3 key){
        vec3 axis=normalize(cross(key,vec3(.3,.1,1.)));
        vec2 uv=abs(vec2(dot(ray,axis),dot(ray,cross(axis,key))));
        float span=1.-smoothstep(.24,.78,uv.x);
        return smoothstep(.1,.65,dot(ray,key))*span*
          (.82*(1.-smoothstep(.035,.085,uv.y))+.38*exp(-7.*uv.y));
      }
      void main(){
        vec3 normalLocal;
        surface(vLocal,normalLocal);
        vec3 n=normalize(normalMatrix*normalLocal);
        vec3 eye=normalize(vEye);
        vec3 radial=normalize(vRadial);
        vec3 key=normalize(uKey+vec3(uPointer*.085,0.));
        float facing=clamp(dot(eye,n),0.,1.);
        float edge=pow(1.-facing,3.);
        vec3 r=reflect(-eye,n);
        vec3 through=refract(-eye,n,.755);
        // Approximate the second interface using the exit point of a chord.
        vec3 exitNormal=normalize(radial-2.*through*dot(through,radial));
        vec3 inner=reflect(through,exitNormal);
        float incidence=dot(key,n);
        float light=.012+.09*pow(max(0.,incidence),3.);
        light+=strip(r,key)*.92;
        light+=strip(inner,key)*.73;
        light+=.32*pow(max(dot(inner,key),0.),6.);
        float caustic=dot(exitNormal,key);
        // Two thin refracted images of the same softbox, just inside the rim.
        float fold = dot(inner,normalize(vec3(.46,.65,.35)))+.18*dot(n,key);
        float span = smoothstep(.1,.7,abs(dot(exitNormal,vec3(.6,-.7,.1))));
        light+=.2*exp(-18.*abs(caustic+.74))+.58*exp(-160.*abs(caustic+.76));
        light+=span*(.35*exp(-14.*abs(fold-.3))+.78*exp(-175.*abs(fold-.34)));
        float bend=dot(reflect(r,exitNormal),key);
        light+=.24*pow(max(bend,0.),16.)+.54*exp(-120.*abs(bend-.935));
        float lip = facing - .38 + .16*incidence;
        light+=.3*exp(-30.*abs(lip))+.78*exp(-225.*abs(lip));
        light*=.85+.15*sin(12.*facing);
        light+=edge*(.31+.37*abs(incidence))+.11*pow(1.-facing,1.3);
        light+=.62*exp(-100.*abs(facing-.23))*smoothstep(-.4,.6,incidence);
        light+=uReveal*edge*.7;
        gl_FragColor=vec4(mix(uInk,uSnow,min(light,1.)),uVisibility);
      }
    `,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), material)
  mesh.renderOrder = -1
  mesh.visible = false
  return {
    mesh,
    uniforms,
    shared,
    dispose() {
      mesh.geometry.dispose()
      material.dispose()
    },
  }
}
