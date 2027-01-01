uniform float t, flow, hit, mirrorPass;
uniform vec4 music; // RMS, low, voice, chime
uniform sampler2D grain;
uniform vec4 fog;
uniform vec2 viewport;
uniform float paper;
const float TAU = 6.28318530718;
const float PI = 3.14159265359;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float gauss(float x){return exp(-x*x);}
float hash21(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float n(vec2 x){return texture2D(grain,(x+.5)/512.).x;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float fbm(vec2 p){
  float a=n(p)*.5;
  p=mat2(1.78,1.06,-1.06,1.78)*p+17.3; a+=n(p)*.26;
  p=mat2(1.78,1.06,-1.06,1.78)*p+13.1; a+=n(p)*.135;
  p=mat2(1.78,1.06,-1.06,1.78)*p+9.9; a+=n(p)*.07;
  p=mat2(1.78,1.06,-1.06,1.78)*p+2.3; a+=n(p)*.035;
  return a;
}
float turbulence(vec2 p){
  return fbm(p+3.8*vec2(fbm(p*.82),fbm(p*.98+91.3)));
}
