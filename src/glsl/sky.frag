varying vec2 st;
uniform float horizon,yaw,haze,stars,nebula,moon;
uniform vec3 zenith,middle,edge,cloud,sunColor;
uniform vec4 sun;
float stellar(vec2 p,float k){
  vec2 cell=floor(p);
  vec4 r=texture2D(grain,(cell+.5)/512.);
  vec2 d=fract(p)-.14-.72*r.xy;
  float radius=.012+.055*pow(r.b,10.);
  float s=exp(-dot(d,d)/radius/radius);
  float flash=.53+.47*cos(t*(r.x+1.)+r.w*41.);
  s+=.12*gauss(length(d)*5.)+step(.96,r.b)*.32*gauss(d.x*65.)*gauss(d.y*5.);
  return step(k,r.a)*s*(.43+1.6*r.b*r.b)*(.54+.66*flash);
}
vec3 galaxy(vec2 p) {
  vec2 g=rot(-.36)*(p-vec2(-.05,.44));
  g.y+=.09*sin(g.x*4.+.1*t)+.14*fbm(g*4.+t*.004);
  vec2 h=g*vec2(2.2,7.);
  float dust=turbulence(h+t*.009);
  float filaments=fbm(h*5.1+vec2(dust*5.6,dust*10.1));
  float core=gauss(g.y*5.4)*smoothstep(.13,.91,dust+.44*filaments);
  float veil=gauss(g.y*2.9)*fbm(h*.82);
  vec3 tone=mix(vec3(.219,.335,.374),vec3(.432,.397,.358),smoothstep(.2,.78,fbm(g*4.+42.)));
  vec3 c=tone*(veil*.71+core*.39);
  c+=vec3(.69,.79,.78)*core*pow(filaments+.17,3.)*.55;
  c+=vec3(.88,.78,.57)*gauss(g.y*9.)*pow(max(.0,filaments+.37*dust-.32),3.)*.76;
  return c;
}
void main(){
  float line=mix(horizon,1.-horizon,mirrorPass);
  vec2 p=vec2((st.x-.5)*1.77777778-yaw*1.42,st.y-line);
  float y=max(0.,p.y);
  float r=length(p-sun.xy);
  vec3 sky=mix(edge,middle,smoothstep(-.022,.29,y));
  sky=mix(sky,zenith,smoothstep(.14,.72,y));
  sky+=sunColor*sun.w*(.17-.13*paper+.027*moon)*exp(-r*3.9);
  if(nebula>.001)sky+=nebula*galaxy(p);
  if(stars>.001){
    vec2 q=p+vec2(.002*t,.0006*t);
    float a=stellar(q*36.,.78)+stellar(q*81.,.51)*.75+stellar(q*158.,.34)*.49;
    sky+=a*stars*mix(vec3(.73,.84,.86),vec3(1.,.87,.68),n(floor(q*36.)+350.))*(.39+.61*smoothstep(.01,.51,y));
  }
  vec2 d=p-sun.xy;
  float sunR=max(.001,sun.z);
  float feather=.0014+.0018*moon;
  float disc=1.-smoothstep(sunR-feather,sunR+feather,r+.0016*paper*(n(p*196.)-.5));
  float light=gauss((r-sunR)/(.054+.048*moon));
  // One paper disc for the sky and its reflected pass, lit under the same moving wash.
  vec3 solar=sunColor*(.973+.048*smoothstep(-sunR,sunR,d.y));
  solar*=1.+(.039+.031*moon)*(fbm(d*vec2(35.,52.))-.5);
  sky+=sunColor*sun.w*light*(.083-.062*paper+.042*moon);
  sky=mix(sky,solar,disc*sat(sun.w));
  if(haze>.001){
    vec2 q=vec2(p.x+flow*.007,p.y+.038*sin(p.x*3.+t*.031));
    vec2 cp=q*vec2(3.3,10.);
    float field=fbm(cp+vec2(t*.01,fbm(cp*.55)*3.1));
    float lay=fbm(cp*vec2(.87,2.95)+field*2.7);
    float wisps=fbm(cp*vec2(1.26,6.8)+field*6.9);
    float w=field*.54+lay*.34+wisps*.12;
    float density=smoothstep(.36,.77,w)*(.42+.66*gauss((y-.16)*4.));
    float lit=pow(sat((w-.29)*3.4),3.)*(.25+.69*light);
    vec3 base=mix(cloud*.64,cloud,sat(.8*lay+.49*wisps+.34*paper));
    base+=sunColor*lit*.21*sun.w*(1.-paper);
    sky=mix(sky,base,sat(haze*density*(1.-.43*disc*moon)));
    sky+=sunColor*(1.-paper)*haze*sun.w*gauss(r*2.6)*.046*
      fbm(vec2(atan(d.y,d.x)*13.+t*.08,r*2.));
  }
  if(moon>.0){
    float fall=max(0.,-d.y);
    float veil=gauss((d.x-.31*fall)/(.077+.64*fall))*smoothstep(.02,.18,fall);
    sky+=sunColor*moon*sun.w*veil*(.024+.061*fbm(vec2((d.x-.31*fall)*38.+.032*flow,y*4.)));
  }
  if(nebula>.001)sky=mix(edge,sky,smoothstep(-.008,.053,p.y));
  gl_FragColor=vec4(sky,1.);
}
