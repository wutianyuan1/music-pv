varying vec3 w;
uniform sampler2D reflectedScene;
uniform vec3 ocean,edge,sunColor;
uniform vec4 sun,surf,ring,echo;
uniform float horizon,yaw,moon,swell;
// Ring radius is in world space. Fade fine strokes before they alias near the horizon.
vec2 ripple(vec2 q,vec4 drop){
  if(drop.z<0.||drop.w<=0.)return vec2(0.);
  float d=length(q-drop.xy);
  float x=d-drop.z;
  float band=(1.-smoothstep(.08,.55,fwidth(d)))*smoothstep(0.,.28,d);
  float fade=gauss(x*.84)*drop.w*(1.-smoothstep(-.08,.23,x))*band;
  float crest=cos(10.4*x+.16*n(q*8.));
  return vec2(.14*crest,pow(.5+.5*crest,6.)-.23)*fade;
}
void main() {
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 q=w.xz;
  float d=distance(w,cameraPosition);
  float f=1./(1.+d*.085);
  vec2 p=q*vec2(.81,3.4);
  float phase=flow*.64+t*.33;
  float a=n(p*.54+vec2(phase*.42,phase));
  float b=n(p*1.74+vec2(-phase,phase*.5)+a);
  float e=n(p*4.2+vec2(phase*1.4,.3*phase)+b*2.);
  float h=n(p*9.8+vec2(1.,-1.)*phase*1.3+2.*a);
  float waves=dot(vec4(a,b,e,h)-.5,vec4(.63,.48,.24,.12));
  if(swell>0.)waves=dot(vec3(a,b,e)-.5,vec3(.65,.34,.075));
  float ridges=waves*surf.x*(.91+.19*music.y+.1*hit);
  vec2 rings=ripple(q,ring)+ripple(q,echo);
  ridges+=rings.x;
  // Broad, oblique wave fronts roll towards the viewer. The short ripples ride on them.
  float wash=0.,foam=0.;
  if(swell>.0){
    vec2 g=q*vec2(.15,.39);
    float wind=fbm(g*.62-vec2(.18,.19)*phase);
    float crest=sin(g.y*3.74-g.x*1.31-phase*1.25+3.1*wind+.64*sin(g.x*2.6));
    float back=cos(2.46*g.y+1.87*g.x-.81*phase+2.73*wind);
    wash=(.67*crest+.33*back)*swell*(1.-smoothstep(25.,75.,d));
    foam=smoothstep(.38,1.06,wash+.43*waves)*(.32+.28*a+.4*b);
    ridges+=.18*wash;
  }
  vec2 refl=vec2(uv.x,1.-uv.y);
  refl+=vec2(b-.5,waves*1.8)*surf.x*f*vec2(.019,.064);
  refl.y+=ridges*f*.36;
  vec3 reflection=texture2D(reflectedScene,clamp(refl,.001,.999)).rgb;
  float haze=1.-exp(-.014*max(d-17.,0.));
  float reflectivity=surf.y*(.95-.25*f)+.1*haze;
  reflectivity*=1.-swell*.42*(1.-haze);
  vec3 hue=mix(ocean,edge,haze*.79);
  vec3 c=mix(hue,reflection,reflectivity);
  c+=vec3(.093,.136,.122)*wash+vec3(.159,.144,.107)*foam;
  c+=waves*surf.x*(.087+.11*f);
  float light=(uv.x-.5)*1.77778-yaw*1.42-sun.x;
  vec3 tint=mix(mix(sunColor,vec3(1.,.82,.55),.68*paper),vec3(.76,.85,.84),moon);
  if(swell>0.){
    // A wide band of sunset light follows the long waves across the dunes.
    float glow=gauss((light+.035*wash)*mix(8.6,3.3,f))*sun.w;
    float sheen=smoothstep(-.37,.59,.64*waves+.34*wash+.14*(a-.5));
    float ripples=smoothstep(.12,.61,waves+.23*(b-.5)+.1*wash);
    c+=tint*(surf.w*glow*(.048+.23*sheen+.26*ripples)+surf.z*foam);
  }else{
    float trace=gauss((light+.022*ridges)*mix(13.,4.2,f))*sun.w;
    float glitter=smoothstep(.23,.5,b*.16+waves+e*.12)*(.55+.45*h);
    float lines=smoothstep(.51,.69,waves+h*.19+a*.06);
    c+=trace*glitter*tint*surf.w*(.52+.14*music.w);
    c+=lines*(.12+.38*trace)*tint*surf.w;
    c+=surf.z*vec3(.49,.69,.69)*smoothstep(.46,.72,ridges+.19*e+.15*h);
  }
  c+=mix(vec3(.84,.69,.49),vec3(.68,.79,.77),.48+.52*moon)*rings.y*(.56+b*.55);
  c=mix(c,edge,haze*haze*.69);
  gl_FragColor=vec4(c,1.);
}
