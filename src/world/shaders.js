// GLSL for the dot world.

// Every dot: hills, stars and the panels made of dots
export const DOTS_VERT = `#version 300 es
precision highp float;
layout(location=0)in vec4 p;
layout(location=1)in vec4 c;
layout(location=2)in vec4 r;
uniform mat3 V;
uniform vec3 eye;
uniform float t,asp,noise,px,lite,vel,F;
uniform vec3 mouse;
uniform vec4 wave[3];
uniform vec4 obj;
out vec3 col;
out float al;
void main(){
  vec3 q=p.xyz;
  float kind=obj.x;
  vec3 rr=r.xyz-.5;
  vec3 wob=sin(q.yzx*2.3+t*.7+r.w*6.28)*sin(q.zxy*1.7-t*.5);
  float d0=distance(q,eye);
  float loose;
  if(kind<.5)loose=noise*.10+step(.985-noise*.05,r.w)*noise*(1.2+.6*sin(t*.4+r.x*9.));
  else if(kind<1.5){
    loose=p.w*(.3+noise)+smoothstep(6.9,11.,d0)*1.6+noise*.035*obj.z+step(.99-noise*.05,r.w)*noise*.7;
  }
  else loose=.6;
  loose+=vel*.35*r.x*(kind<.5?.5:1.);
  q+=(rr*1.3+wob*.7)*loose+wob*.012;
  vec3 v=V*(q-eye);
  float w=-v.z;
  vec2 s=v.xy*F/w;
  s.x/=asp;
  vec2 d=(s-mouse.xy)*vec2(asp,1.);
  s+=normalize(d+1e-4)*exp(-dot(d,d)*26.)*(.03+.09*r.y)*mouse.z/vec2(asp,1.);
  float glow=0.;
  for(int i=0;i<3;i++){
    if(wave[i].w<=0.)continue;
    vec2 e=(s-wave[i].xy)*vec2(asp,1.);
    float l=length(e)+1e-4,g=(l-wave[i].z*1.15)*7.;
    float ring=exp(-g*g)*wave[i].w;
    s+=e/l*ring*(.05+.13*r.y)/vec2(asp,1.);
    glow+=ring;
  }
  gl_Position=vec4(s*w,(w*1.002-.2),w);
  if(w<.12)gl_Position=vec4(2,2,2,1);
  if(kind<.5||kind>1.5){
    float h=c.r,L=c.g;
    vec3 lo=mix(vec3(.06,.13,.42),vec3(.56,.66,.88),lite),mi=mix(vec3(.24,.50,.98),vec3(.10,.28,.78),lite),hi=mix(vec3(1.,.46,.20),vec3(.86,.25,.04),lite),tp=mix(vec3(1.,.90,.74),vec3(.42,.08,.02),lite);
    col=mix(mix(mix(lo,mi,smoothstep(.12,.46,h)),hi,smoothstep(.50,.70,h)),tp,smoothstep(.74,.95,h));
    col=lite>.5?mix(col,col*.45,(1.-L)*.7):col*(.42+1.15*L);
    if(kind>1.5)col=mix(vec3(.55,.66,.9),vec3(.25,.33,.5),lite);
  }
  else{
    col=c.rgb;
    float L=dot(col,vec3(.3,.59,.11));
    if(lite>.5)col=pow(col,vec3(1.3))*mix(1.,.72,smoothstep(.35,.95,L));
    else col=col*1.08+mix(.12,0.,smoothstep(0.,.3,L))*vec3(.8,.95,1.3);
  }
  col=mix(col,mix(vec3(1.,.86,.68),vec3(.86,.25,.04),lite),min(glow,1.)*.75);
  al=smoothstep(.15,1.2,w);
  if(kind>.5&&kind<1.5&&r.y*.98<obj.w)gl_Position=vec4(2,2,2,1);
  gl_PointSize=clamp(px*obj.y*(1.+r.z*.7)*(1.+glow*.7)*6./w,1.,px*7.);
}
`

export const DOTS_FRAG = `#version 300 es
precision mediump float;
in vec3 col;
in float al;
out vec4 o;
void main(){
  vec2 d=gl_PointCoord-.5;
  if(dot(d,d)>.25)discard;
  o=vec4(col,al);
}
`

// The sharp version of a panel, revealed cell by cell
export const PANEL_VERT = `#version 300 es
precision highp float;
layout(location=0)in vec3 p;
layout(location=1)in vec2 a;
uniform mat3 V;
uniform vec3 eye;
uniform float asp,F;
out vec2 uv;
void main(){
  uv=a;
  vec3 v=V*(p-eye);
  float w=-v.z;
  gl_Position=vec4(v.x*F/asp,v.y*F,w*1.002-.2,w);
}
`

export const PANEL_FRAG = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D tx;
uniform float k,ar,dk;
out vec4 o;
float h(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec2 g=floor(uv*vec2(150.,150./ar));
  vec2 e=min(uv,1.-uv)*vec2(ar,1.);
  if(h(g)*.98>=k-smoothstep(.02,0.,min(e.x,e.y))*.5)discard;
  o=texture(tx,uv);
  if(o.a<.04)discard;
  o.rgb*=dk;
}
`

// A hidden solid ball, so the far side of the planet does not show through
export const CORE_VERT = `#version 300 es
precision highp float;
layout(location=0)in vec3 p;
uniform mat3 V;
uniform vec3 eye;
uniform float asp,F;
void main(){
  vec3 v=V*(p-eye);
  float w=-v.z;
  gl_Position=vec4(v.x*F/asp,v.y*F,w*1.002-.2,w);
}
`

export const CORE_FRAG = `#version 300 es
precision mediump float;
out vec4 o;
void main(){
  o=vec4(0);
}
`
