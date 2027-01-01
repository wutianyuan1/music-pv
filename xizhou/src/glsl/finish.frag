varying vec2 st;
uniform sampler2D plate,second,b1,b2,b3,fibres,lyric;
uniform float bloom,edgeDark,veil,transition,subtitle,age,style;
float bright(vec3 c){return dot(c,vec3(.28,.51,.21));}
vec3 soften(sampler2D image,vec2 p) {
  vec2 d=vec2(.58)/viewport;
  vec3 c=texture2D(image,p).rgb;
  vec3 a=texture2D(image,p+d).rgb;
  vec3 b=texture2D(image,p+vec2(-d.x,d.y)).rgb;
  vec3 f=texture2D(image,p+vec2(d.x,-d.y)).rgb;
  vec3 e=texture2D(image,p-d).rgb;
  vec3 diff=abs(a-e)+abs(b-f);
  return mix(c,.25*(a+b+f+e),.44*smoothstep(.17,.7,bright(diff)));
}

// A local time bias keeps every pixel moving over the entire dissolve.
// At k=0 and k=1 the two plates are exact, including their antialiasing.
vec3 crossfade(vec2 uv,vec3 a,vec3 b,float k){
  vec2 p=uv-.5;
  float bias,amount;
  vec3 wash;
  if(style<.5){
    vec2 q=uv*vec2(5.1,3.6);
    float spread=fbm(q+vec2(4.7,1.3));
    float pool=fbm(q*1.48+vec2(2.7*spread,1.3*spread));
    float fibre=fbm(q*4.6+pool*4.);
    float wet=.44*spread+.43*pool+.13*fibre;
    bias=8.2*(wet-.5)+2.9*(.45-length(p*vec2(1.32,1.)));
    wash=mix(vec3(.39,.49,.46),vec3(.95,.89,.74),wet);
    amount=.095+.07*pool;
  }else if(style<1.5){
    vec2 q=vec2(uv.x-.17*k,uv.y+.052*sin(5.*uv.x+1.1*k));
    float billow=fbm(q*vec2(3.1,8.7));
    float mist=fbm(q*vec2(3.8,22.)+billow*2.4);
    bias=(.7*billow+.3*mist-.5)*4.7-.94*p.y-.83*p.x;
    wash=mix(vec3(.72,.81,.8),vec3(.97,.93,.84),billow);
    amount=.085+.24*smoothstep(.23,.82,mist);
  }else if(style<2.5){
    float y=uv.y-.18*p.x+.037*sin(4.3*uv.x);
    float drag=fbm(vec2(uv.x*2.9,y*17.));
    float streak=fbm(vec2(uv.x*3.,y*186.+drag*3.3));
    float hair=n(vec2(uv.x*6.,y*410.+2.3*drag));
    bias=-7.3*p.x+1.38*p.y+3.1*(drag-.5)+3.8*(streak-.5)+.72*(hair-.5);
    wash=vec3(.959,.926,.838);
    amount=.08+.39*smoothstep(.42,.8,streak+.25*(hair-.5));
  }else{
    float halo=gauss(length((p-vec2(.055,.02))*vec2(2.4,1.83)));
    float paperCloud=fbm(uv*vec2(4.3,6.6));
    bias=3.5*(halo-.52)+1.5*(paperCloud-.5);
    wash=mix(vec3(.89,.72,.51),vec3(1.,.937,.795),halo);
    amount=.14+.23*halo;
  }
  float w=k/(k+(1.-k)*exp2(-bias));
  float edge=4.*w*(1.-w);
  return mix(mix(a,b,w),wash,amount*edge*edge);
}
void main(){
  vec2 p=st-.5;
  vec2 px=st*vec2(1600.,900.);
  vec4 dust=texture2D(grain,px/512.);
  float granule=texture2D(grain,st*viewport/512.).x-.5;
  vec2 uv=st;
  if(paper>.0)uv+=(dust.xy-.5)*.00052*paper;
  vec3 c=max(soften(plate,uv),vec3(0.));
  if(transition>0.)c=crossfade(uv,c,max(soften(second,uv),vec3(0.)),transition);
  vec3 blur=max(texture2D(b1,uv).rgb*.32+texture2D(b2,uv).rgb*.49+texture2D(b3,uv).rgb*.84,vec3(0.));
  c+=blur*bloom/(1.+.39*blur);
  if(paper>.0){
    vec3 sheet=texture2D(fibres,px/1024.).rgb;
    float paperNoise=fbm(px*.024)-.5;
    c*=1.+paper*((sheet-.5)*.54+paperNoise*.071+(dust.z-.5)*.032);
    c+=paper*vec3(.019,.014,.008)*(.67+granule);
  }
  c=mix(c,vec3(1.,.959,.838),veil);
  c*=1.-edgeDark*pow(dot(p,p)*1.82,1.45);
  c+=granule*(.019+paper*.023);
  // Mild shoulder for the gold leaf and high radiance cores.
  c=min(c,vec3(.86))+.14*(1.-exp(-max(c-.86,0.)*7.14));
  if(subtitle>.0&&st.x>.818){
    vec2 q=vec2((st.x-1.)*1280./232.+1.,st.y);
    float a=(1.-subtitle);
    float m=(1.-smoothstep(age*2.55,age*2.55+.31,1.-q.y+.08*(1.-q.x)));
    q+=a*a*(dust.xy-.5)*vec2(.026,.006);
    q.y+=.012*a;
    vec4 text=textureLod(lyric,q,max(.0,log2(2160./viewport.y)));
    c=mix(c,text.rgb,subtitle*text.a*(.32+.68*m));
  }
  gl_FragColor=vec4(c,1.);
}
