import * as T from 'three'
import { realms, seedRandom } from './palettes'

// A smooth, tiling single-channel texture is also used for stars and lunar relief.
function cloudMap() {
  const random = seedRandom(14)
  const noise = new Uint8Array(128 * 128)
  for (let i = 0; i < noise.length; i++) noise[i] = random() * 255
  const texture = new T.DataTexture(noise, 128, 128, T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function atmosphere(root: T.Group, index: number) {
  const p = realms[index]
  const noise = cloudMap()
  const time = { value: 0 }
  const inputs = {
    clock: time,
    grain: { value: noise },
    zenith: { value: new T.Color(p.sky[0]) },
    middle: { value: new T.Color(p.sky[1]) },
    haze: { value: new T.Color(p.sky[2]) },
    sun: { value: new T.Color(p.sun) },
    lunar: { value: new T.Vector3(...p.moon) },
  }
  const material = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    side: T.BackSide,
    uniforms: inputs,
    defines: { REALM: index },
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
      }
    `,
    fragmentShader: `
      uniform vec3 zenith, middle, haze, sun, lunar;
      uniform float clock;
      uniform sampler2D grain;
      varying vec3 dir;

      float noise(vec2 p) { return texture2D(grain,p / 128.).r; }
      float cloud(vec2 p) {
        return .54 * noise(p) + .26 * noise(p * 2.1) + .14 * noise(p * 4.3) + .06 * noise(p * 8.4);
      }
      void main() {
        vec3 v = normalize(dir);
        float h = max(0.,v.y);
        vec3 sky = mix(middle, zenith, smoothstep(0.,.52,h));
        sky = mix(sky, haze, .88 * exp(-14. * h));
        vec2 st = v.xy + v.z * vec2(.15, .16);
        vec3 origin = normalize(vec3(lunar.xy, -1.));
        float d = distance(v, origin) / lunar.z;
        float glow = exp(-d * .85);

        #if REALM != 1
          vec2 star = st * 158.;
          float bright = noise(floor(star) + .5);
          float flicker = .75 + .25 * sin(clock * 2.4 + bright * 370.);
          sky += (1.-smoothstep(.06,.24,length(fract(star)-.5))) * flicker
                 * smoothstep(.95,1.,bright) * smoothstep(.04,.17,h) * .92;
        #endif
        #if REALM == 2
          float stripe = .23 + .059*sin(v.x*6.+clock*.2) + .04*noise(vec2(st.x*7.,clock*.05));
          float light = exp(-abs(h-stripe)*16.) * (.28+.72*noise(vec2(st.x*88.,clock*.2)));
          sky += light * vec3(.04,.53,.26) * smoothstep(.12,.28,h);
        #endif

        sky += sun * (.49 * glow + .068 * exp(-.26*d));
        float disk = 1.-smoothstep(.989,1.01,d);
        vec2 moonUV = (v.xy-origin.xy) / lunar.z;
        #if REALM == 4
          float halo = exp(-abs(d-1.)*48.)*2. + exp(-abs(d-1.)*7.);
          vec2 ray = normalize(moonUV+vec2(.000001));
          float detail = cloud(ray*26. + clock*.29);
          float corona = max(.0,detail-.42) * exp(-abs(d-1.)*2.9);
          sky += sun * (halo + 2.9*corona);
          sky = mix(sky,vec3(.006,.002,.018)+.1*sun*pow(min(1.,d),20.),disk);
          sky += sun * exp(-abs(d-1.)*113.) * 2.;
          sky += sun * .45*exp(-pow(abs(moonUV.y)*70.,2.))*exp(-2.*abs(d-1.)) * (1.-disk);
        #elif REALM == 1
          sky = mix(sky,sun*1.6,disk);
        #else
          vec3 relief = sun * (.58 + .44*cloud(moonUV*6.) + .34*pow(min(d,1.),4.));
          sky = mix(sky,relief,disk);
        #endif

        // Slow, wind-swept layers of high cloud.
        vec2 plane = v.xz / (.155+h) * vec2(2., 6.) + vec2(clock*.033,0.);
        float mist = cloud(plane);
        float bands = smoothstep(.44,.76,mist)*smoothstep(.0,.055,h)*(1.-smoothstep(.72,1.,h));
        vec3 edge = haze*.9 + (.7+2.1*glow)*sun*smoothstep(.44,.55,mist)*(1.-smoothstep(.55,.67,mist));
        #if REALM == 4
          bands *= 1.-exp(-d*.64);
          bands *= 1.-disk;
        #endif
        sky = mix(sky, mix(edge,zenith+.085*haze,smoothstep(.50,.70,mist)), bands*.73);
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const sky = new T.Mesh(new T.SphereGeometry(1, 18, 15), material)
  sky.frustumCulled = false
  sky.renderOrder = -20
  root.add(sky)

  if (index === 3) {
    const water = new T.Mesh(
      new T.PlaneGeometry(210, 210),
      new T.ShaderMaterial({
        uniforms: inputs,
        vertexShader: `
          varying vec3 wp;
          void main() {
            vec4 world = modelMatrix*vec4(position, 1.);
            wp = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: `
          uniform sampler2D grain;
          uniform float clock;
          uniform vec3 lunar, haze;
          varying vec3 wp;
          void main() {
            vec2 p = wp.xz*vec2(.024,.094);
            float ripple = texture2D(grain, p+vec2(.008*clock,0.)).r * .35
                         + texture2D(grain, p*.27 - vec2(.004*clock,.002*clock)).r * .65;
            vec3 dir = normalize(wp-cameraPosition);
            float d = distance(dir.xz,normalize(vec2(lunar.x,-1.)));
            float glint = exp(-d*6.) * smoothstep(.32,.71,ripple);
            vec3 col = mix(vec3(.038,.001,.025),haze,(.04 + .29*ripple)*pow(1.+dir.y,2.));
            col += vec3(1., .142, .047)*(.08*smoothstep(.68,.8,ripple)+1.4*glint);
            gl_FragColor = vec4(col,1.);
            #include <colorspace_fragment>
          }
        `,
      }),
    )
    water.rotation.x = -Math.PI / 2
    water.position.y = -0.38
    root.add(water)
  }
  return {
    update(t: number) {
      time.value = t
    },
    dispose() {
      noise.dispose()
    },
  }
}

// Ground lamps and drifting motes share one additive pass. A smaller solid
// point is embedded in the drifting particles, while lamp halos stay diffuse.
export function dust(root: T.Group, index: number, lamps: number[]) {
  const random = seedRandom(index)
  const points = [...lamps]
  const count = index === 2 ? 340 : 180
  for (let i = 0; i < count; i++) {
    points.push((random() - 0.5) * 27, random() * 7.5, (random() - 0.5) * 27, 0.035 + 0.045 * random())
  }
  const brush = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  brush.setIndex(quad.index)
  brush.setAttribute('position', quad.getAttribute('position'))
  brush.setAttribute('uv', quad.getAttribute('uv'))
  brush.setAttribute('star', new T.InstancedBufferAttribute(new Float32Array(points), 4))
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: {
      clock,
      lamp: { value: new T.Color(realms[index].glow) },
      dust: { value: new T.Color([0xffde95, 0xff7019, 0xc4f5ff, 0xff6344, 0xffbf63][index]) },
    },
    defines: { REALM: index },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float clock;
      attribute vec4 star;
      varying vec2 coord;
      varying float alpha;
      varying float halo;
      void main() {
        vec3 center = star.xyz;
        coord = uv-.5;
        float seed = star.x * 13. + star.z;
        halo = step(.2, star.w);
        float scale = star.w;
        alpha = .88+.12*sin(seed+clock*3.);
        if (halo < .5) {
          float rate = .3+.2*sin(seed);
          #if REALM == 1 || REALM == 2
            rate *= -1.25;
          #endif
          center.y = mod(star.y+clock*rate,7.5);
          center.xz += vec2(.72*sin(seed+clock*.82),.67*cos(seed*.28+clock*.7));
          alpha *= smoothstep(0., .4, center.y) * smoothstep(0.,1.,7.5-center.y);
          alpha *= .6+.4*cos(seed+clock*2.);
          #if REALM == 1
            scale *= 2.;
            coord.x += .7*cos(seed+clock)*coord.y;
          #endif
        }
        vec4 mv = viewMatrix*vec4(center,1.);
        alpha *= smoothstep(1.,3.8,-mv.z);
        mv.xy += position.xy * scale;
        gl_Position = projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      uniform vec3 lamp, dust;
      varying vec2 coord;
      varying float alpha, halo;
      void main() {
        float r = length(coord)*2.;
        float intensity = mix(1.-smoothstep(.12,.93,r),.64*pow(max(0.,1.-r),3.),halo);
        gl_FragColor = vec4(mix(dust,lamp,halo), intensity*alpha);
        #include <colorspace_fragment>
      }
    `,
  })
  const stars = new T.Mesh(brush, material)
  stars.frustumCulled = false
  stars.renderOrder = 3
  root.add(stars)
  return (t: number) => {
    clock.value = t
  }
}
