varying vec2 st;
uniform sampler2D image,other;
uniform float first,progress;
uniform vec2 delta;
vec3 safe(vec3 c) {
  return vec3(
    c.r>=0.&&c.r<6e4?c.r:0.,
    c.g>=0.&&c.g<6e4?c.g:0.,
    c.b>=0.&&c.b<6e4?c.b:0.
  );
}
vec3 tap(vec2 uv) {
  vec3 c=safe(texture2D(image,uv).rgb);
  if(first<.5)return c;
  if(progress>.0)c=mix(c,safe(texture2D(other,uv).rgb),progress);
  float high=max(c.x,max(c.y,c.z));
  return clamp(c*smoothstep(.79,1.36,high)*.59,vec3(0.),vec3(2.5));
}
void main(){
  vec3 c=tap(st)*.227027;
  c+=.316216*(tap(st+delta*1.384615)+tap(st-delta*1.384615));
  c+=.070270*(tap(st+delta*3.230769)+tap(st-delta*3.230769));
  gl_FragColor=vec4(c,1.);
}
