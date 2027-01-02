// 🌌 Everything here runs on the GPU once, at bake time, and is saved as 360° equirectangular images.
const common = /* glsl */`#version 300 es
precision highp float; out vec4 o; uniform vec2 res, off; const float PI=3.14159265;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 R3=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int n){float a=.5,s=0.,t=0.;for(int i=0;i<n;i++){s+=a*n3(p);t+=a;p=R3*p*2.03+1.7;a*=.5;}return s/t;}
float ridge(vec3 p,int n){float a=.5,s=0.,t=0.;for(int i=0;i<n;i++){float q=1.-abs(n3(p)*2.-1.);s+=a*q*q;t+=a;p=R3*p*2.07+3.1;a*=.52;}return s/t;}
vec3 dirOf(vec2 uv){float th=(1.-uv.y)*PI,ph=uv.x*2.*PI;return vec3(-cos(ph)*sin(th),cos(th),sin(ph)*sin(th));} // matches THREE.SphereGeometry UVs
vec3 stars(vec3 d,float dens){vec3 c=vec3(0);for(int L=0;L<4;L++){float s=90.+float(L)*85.;vec3 p=d*s,i=floor(p);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 q=i+vec3(x,y,z),r=h3(q+float(L)*17.);if(r.x>dens*(.0022+.0021*float(L)))continue;
  vec3 sd=normalize(q+.15+.7*h3(q+7.));float a=length(d-sd);float m=pow(h1(q+3.),14.);float rad=.00036+m*.00062;
  float b=exp(-a*a/(rad*rad))*(.10+.5*pow(h1(q+5.),4.)+m*5.)+m*.0000009/(a*a+.000005);float t=r.y;vec3 tc=mix(mix(vec3(1.,.62,.38),vec3(1.,.95,.88),smoothstep(0.,.45,t)),vec3(.6,.75,1.),smoothstep(.55,1.,t));c+=tc*b;}}return c;}
vec3 tone(vec3 c){c=max(c,0.);return pow((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),vec3(1./2.2));}
vec3 sunGlow(vec3 d,vec3 s,vec3 c,float k){float a=acos(clamp(dot(d,s),-1.,1.));return c*k*(smoothstep(.02,.014,a)*30.+.012/(a*a+.003)+.05/(a+.12)*.14 - .004*k*0.);}
`
const main = body => `${common}${body}
void main(){vec2 uv=(gl_FragCoord.xy+off)/res;vec3 d=dirOf(uv);vec3 c=scene(d);c+=(h1(vec3(gl_FragCoord.xy+off,1.))-.5)/190.;o=vec4(c,1.);}`

// ☁️ Volumetric nebula: short ray-march through warped noise, with dark dust in front of glowing gas
const nebula = ({ scale, warp, dens, cols, dust = 1, band = 0, axis = [0, 1, 0], seed = 0, star = 1, gain = 1, sun, sunCol = [1, .85, .7], sunK = 1, core }) => main(/* glsl */`
vec3 scene(vec3 d){vec3 ax=normalize(vec3(${axis.map(v => v.toFixed(3))}));float lat=dot(d,ax);float bandM=${band ? `exp(-lat*lat*${band.toFixed(2)})` : '1.'};
 vec3 acc=vec3(0);float T=1.;
 for(int i=0;i<18;i++){float t=1.+float(i)*.075;vec3 p=d*t*${scale.toFixed(2)}+${seed.toFixed(1)};
  vec3 w=vec3(fbm(p*.9,4),fbm(p*.9+5.2,4),fbm(p*.9+9.7,4))-.5;vec3 q=p+w*${warp.toFixed(2)};
  float a=fbm(q,6);float r=ridge(q*1.6+2.,5);float g=smoothstep(${(1 - dens).toFixed(2)},1.,a*.78+r*.36)*mix(.12,1.,bandM);
  float k=fbm(q*.55+11.,3);vec3 c=mix(vec3(${cols[0]}),vec3(${cols[1]}),smoothstep(.35,.62,k));c=mix(c,vec3(${cols[2]}),smoothstep(.55,.95,r)*.75);
  float du=smoothstep(.5,.74,fbm(q*1.5+21.,5))*${dust.toFixed(2)};
  acc+=T*c*(g*g*2.6+g*.05)*.30;T*=exp(-(g*.30+du*.34));}
 vec3 st=stars(d,${star.toFixed(2)}*(.55+.9*bandM));
 float milky=${band ? `bandM*smoothstep(.3,.75,fbm(d*3.+40.,6))*smoothstep(.72,.4,ridge(d*2.4+7.,5))` : '0.'};
 acc=acc*(.35+.95*smoothstep(.0,.55,dot(acc,vec3(.4,.4,.3))));vec3 c=acc*${gain.toFixed(2)}+st*(.25+.75*T)+vec3(.62,.6,.68)*milky*.07*T+vec3(.0025,.003,.006);
 ${core ? `{vec3 cd=normalize(vec3(${core.dir}));float a=acos(clamp(dot(d,cd),-1.,1.));vec3 u=normalize(cross(cd,vec3(0,1,0))),v=cross(u,cd);float ang=atan(dot(d,v),dot(d,u));float sw=ridge(vec3(cos(ang+a*5.)*3.,sin(ang+a*5.)*3.,a*9.),6);c+=vec3(${core.col})*(pow(sw,2.2)*exp(-a*2.3)*2.2+.035/(a*a+.02));}` : ''}
 ${sun ? `c+=sunGlow(d,normalize(vec3(${sun})),vec3(${sunCol}),${sunK.toFixed(2)})*(.35+.65*T);` : ''}
 return tone(c);}`)

// 🌅 Planet-side sky: scattering gradient, lit cloud decks, mountain silhouettes, moons
const sky = ({ zen, hor, low, sunDir, sunCol, cloud, cloudDark, cover, moons = [], ridgeCol, peaks = 1, starK = 0, sea = false, aurora = 0, ring }) => main(/* glsl */`
float cl(vec3 d,float h){vec3 p=d*(h/max(d.y+.06,.03));return fbm(vec3(p.x*.55+fbm(vec3(p.x,1.,p.z)*.35,4)*1.6,3.,p.z*1.1),8);}
vec3 scene(vec3 d){vec3 S=normalize(vec3(${sunDir}));float y=d.y;float su=max(dot(d,S),0.);
 vec3 c=mix(vec3(${hor}),vec3(${zen}),pow(clamp(y,0.,1.),.5));c=mix(c,vec3(${low}),exp(-max(y,0.)*14.)*.75);c+=vec3(${sunCol})*(pow(su,6.)*.35+pow(su,60.)*.7+pow(su,1800.)*14.)*smoothstep(-.12,.03,y);
 c+=stars(d,.7)*${starK.toFixed(2)}*smoothstep(.05,.6,y);
 ${aurora ? `{vec3 A=vec3(0);for(int i=0;i<26;i++){float h=.55+float(i)*.045;vec3 p=d*(h/max(d.y+.10,.05));vec2 w=vec2(fbm(vec3(p.xz*.55,3.),4),fbm(vec3(p.zx*.55,8.),4))-.5;float n=ridge(vec3(p.xz*.42+w*1.9,1.),4);float v=pow(smoothstep(.55,.98,n),2.);float k=float(i)/26.;float ray=.55+.75*n3(vec3((p.xz+w*3.)*9.,2.));A+=v*ray*mix(mix(vec3(.08,1.,.55),vec3(.10,.75,1.),smoothstep(.1,.5,k)),vec3(.75,.18,1.),smoothstep(.45,1.,k))*exp(-k*2.1);}c+=A*${aurora.toFixed(2)}*smoothstep(.02,.22,y)*.11;}` : ''}
 ${ring ? `{vec3 M=normalize(vec3(${ring.dir})),N=normalize(vec3(${ring.n}));float t=dot(M,N)/dot(d,N);vec3 P=d*t-M;float r=length(P)/sin(${ring.r});bool front=t>0.&&t<1.;float a=acos(clamp(dot(d,M),-1.,1.));if(t>0.&&r>1.28&&r<2.35){float b=fbm(vec3(r*17.,1.,2.),5);float gap=smoothstep(.02,.05,abs(r-1.86));float sh=smoothstep(-.2,.3,1.-step(0.,dot(P,-S))*smoothstep(1.25,.9,length(P-S*dot(P,S))/sin(${ring.r})));float m=smoothstep(1.28,1.36,r)*smoothstep(2.35,2.2,r)*(.25+.95*b)*gap;if(front||a>${ring.r})c=mix(c,vec3(${ring.col})*(.3+1.2*b)*(.25+.75*sh),m*.85);}}` : ''}
 ${moons.map(m => `{vec3 M=normalize(vec3(${m.dir}));float a=acos(clamp(dot(d,M),-1.,1.));if(a<${m.r}){vec3 u=normalize(cross(M,vec3(0,1,0))),v=cross(u,M);vec2 q=vec2(dot(d,u),dot(d,v))/sin(${m.r});float z=sqrt(max(0.,1.-dot(q,q)));vec3 n=u*q.x+v*q.y-M*z;float l=max(dot(n,S),0.);vec3 b=vec3(${m.col})*(.45+.8*fbm(n*${m.f ?? '4.'},6));${m.band ? 'b*=.7+.6*fbm(vec3(0.,(q.y+q.x*.25)*9.+fbm(n*3.,4)*.8,0.),4);' : ''}c=mix(c,c*.72+b*l*1.3,smoothstep(0.,.03,z)*.92);}}`).join('\n')}
 if(y>-.02){for(int i=0;i<3;i++){float h=1.1+float(i)*.9;float n=cl(d,h);float m=smoothstep(${(1 - cover).toFixed(2)},${(1 - cover + .24).toFixed(2)},n)*smoothstep(-.01,.10,y);float n2=cl(normalize(d+S*.05),h);float lit=clamp(.55+(n-n2)*6.,0.,1.);
  vec3 cc=mix(vec3(${cloudDark}),vec3(${cloud}),lit)+vec3(${sunCol})*pow(su,5.)*.7*lit;c=mix(c,cc,m*(.78-.18*float(i)));}}
 float ph=atan(d.z,d.x);vec2 cp=vec2(cos(ph),sin(ph));
 for(int i=0;i<5;i++){float fi=float(i);float hh=(ridge(vec3(cp*(2.2+fi*1.3),fi*9.),7)*.30*${peaks.toFixed(2)}*(1.-fi*.13)-.075-fi*.03);if(y<hh){float fog=1.-fi*.2;float tex=fbm(vec3(cp*30.,y*90.)+fi,5);vec3 rc=vec3(${ridgeCol})*(.45+tex*.9)*(.6+.7*max(dot(normalize(vec3(d.x,.35,d.z)),S),0.));c=mix(rc,mix(vec3(${low}),vec3(${hor}),.45)+vec3(${sunCol})*pow(su,4.)*.3,fog*.82*exp(-max(hh-y,0.)*3.));}}
 ${sea ? `if(y<-.015){vec3 r=vec3(d.x,-y,d.z);float w=ridge(vec3(d.xz/max(-y,.02)*2.2,1.),6);c=mix(vec3(${zen})*.35,mix(vec3(${hor}),vec3(${zen}),.45),pow(1.+y,7.))*(.75+.5*w)+vec3(${sunCol})*pow(max(dot(normalize(r+vec3(0,(w-.5)*.3,0)),S),0.),40.)*1.6;}` : `if(y<-.16)c=mix(c,vec3(${ridgeCol})*.35*(.6+fbm(d*20.,6)),smoothstep(-.16,-.3,y));`}
 return tone(c*c*.55/(c+.35)+c*.16);}`)

// 🌞 The Sunforge: a star so close it is a wall of boiling light, with loops of fire rising off its edge
const star = () => main(/* glsl */`
vec3 heat(float k){return vec3(.75,.10,.012)*smoothstep(0.,.45,k)*.75+vec3(1.,.36,.06)*smoothstep(.38,.85,k)*.95+vec3(1.,.80,.48)*smoothstep(.80,1.2,k)*1.9;}
vec3 scene(vec3 d){vec3 C=normalize(vec3(-.25,.10,-1.));float R=.74;float a=acos(clamp(dot(d,C),-1.,1.));vec3 u=normalize(cross(C,vec3(0,1,0))),v=cross(u,C);float ang=atan(dot(d,v),dot(d,u));vec3 cp=vec3(cos(ang),sin(ang),0.);
 vec3 c=stars(d,.55)*.45+vec3(.006,.003,.004);float ne=fbm(d*2.2+fbm(d*3.,5)*1.6+9.,7);c+=mix(vec3(.10,.012,.03),vec3(.30,.07,.02),ne)*smoothstep(.45,.85,ne)*(.12+1.0*exp(-a*1.1))*.8;
 float fl=fbm(cp*3.+vec3(0,0,a*2.2),7),st=pow(ridge(cp*5.+vec3(0,0,a*.8),6),1.6);float h=max(a-R,0.);
 c+=vec3(1.,.40,.12)*(exp(-h*9.)*1.0+exp(-h*2.8)*.16)*(.25+1.1*st+.4*fl)+vec3(1.,.5,.2)*.012/(h+.05);
 for(int i=0;i<7;i++){float fi=float(i),c0=fi*.9+h1(vec3(fi,2.,1.))*.6-3.1,w=.07+.10*h1(vec3(fi,7.,3.));float da=mod(ang-c0+PI,2.*PI)-PI;float q=length(vec2(da*.74/w,(a-R)/(w*(.7+.7*h1(vec3(fi,4.,8.)))))*1.)+ (fbm(vec3(da*14.,a*14.,fi),5)-.5)*.5;float L=exp(-pow((q-1.)*13.,2.))+.45*exp(-pow((q-.80)*16.,2.))+.3*exp(-pow((q-1.16)*18.,2.));if(a>R-.02)c+=vec3(1.,.34,.10)*L*1.9*smoothstep(.0,.35,ne+.1);}
 if(a<R){float mu=sqrt(max(0.,1.-pow(sin(a)/sin(R),2.)));vec3 n=normalize(u*dot(d,u)/sin(R)+v*dot(d,v)/sin(R)+C*-mu);vec3 w=vec3(fbm(n*3.+1.,5),fbm(n*3.+6.,5),fbm(n*3.+12.,5))-.5;
  float g=ridge(n*9.+w*3.2,7),g2=fbm(n*34.+w*7.,5),spot=smoothstep(.60,.76,fbm(n*2.6+w*1.6+4.,6));float k=.42+.34*g+.24*g2;k*=mix(1.,.30,spot);k+=pow(ridge(n*4.+w*2.5+7.,6),4.)*.5;c=heat(k*(.62+.42*mu))*(.62+.45*pow(mu,.5));c+=vec3(1.,.45,.15)*pow(1.-mu,3.)*.7;}
 return tone(c*.82);}`)

// 🌀 The Between: inside the Crown Gate's passage. Walls of streaming light run from a bright mouth behind to a black hole ahead
const between = () => main(/* glsl */`
vec3 scene(vec3 d){vec3 F=vec3(0,0,-1.);float a=acos(clamp(dot(d,F),-1.,1.));float ang=atan(d.y,d.x);float depth=cos(a)/(sin(a)+.05);
 float tw=ang+depth*.34+.9*sin(depth*.5);vec3 q=vec3(cos(tw),sin(tw),0.);vec3 p=q*1.7+vec3(0,0,depth*.9);vec3 w=vec3(fbm(p*1.1,5),fbm(p*1.1+5.,5),fbm(p*1.1+9.,5))-.5;
 float str=pow(ridge(vec3(q.xy*7.+w.xy*2.,depth*.35+w.z),7),2.2),fine=pow(ridge(vec3(q.xy*24.+w.yz*3.,depth*.5),5),4.);float cl=fbm(p*1.5+w*2.4,8);
 vec3 cA=vec3(.10,.42,1.),cB=vec3(.62,.14,1.),cC=vec3(.10,1.,.85);float m=fbm(q*1.3+vec3(0,0,depth*.3)+4.,4);vec3 col=mix(cA,cB,smoothstep(.38,.62,m));col=mix(col,cC,smoothstep(.60,.78,m)*.8);
 vec3 c=col*(pow(smoothstep(.34,.86,cl),2.)*.55+str*.34*smoothstep(.35,.75,cl)+fine*.42);c=c*c*1.3/(c+.25)+c*.10;c*=.5+.6*smoothstep(0.,1.2,a)*smoothstep(PI,PI*.62,a);c+=stars(d,.5)*.35;
 {float r=a;vec3 disk=vec3(0);float y=d.y+.16*d.x,x=d.x-.16*d.y;float rr=length(vec2(x,y/.17));float sp=atan(y/.17,x);if(a<1.3){float b=fbm(vec3(cos(sp+rr*6.)*rr*9.,sin(sp+rr*6.)*rr*9.,1.),6);float dk=smoothstep(.20,.27,rr)*smoothstep(.95,.30,rr)*(.35+1.1*b);bool inFront=y<0.;float H=.155;disk=mix(vec3(1.,.28,.06),vec3(1.,.74,.42),smoothstep(.75,.22,rr))*dk*1.5*(1.-.45*x/.6);
   float ring=exp(-pow((r-H*1.13)*90.,2.))*2.6+exp(-pow((r-H*1.32)*26.,2.))*.9;float bend=exp(-pow((r-H*1.55)*15.,2.))*(.35+.8*fbm(vec3(cos(ang)*6.,sin(ang)*6.,r*20.),5));
   float hole=smoothstep(H*1.04,H,r);c=mix(c*(.35+.65*smoothstep(H,H*4.,r)),vec3(0),hole);c+=vec3(1.,.72,.42)*(ring+bend)*(1.-hole);if(inFront||r>H*1.02)c+=disk;c+=vec3(1.,.45,.18)*.010/(r*r+.03)*(1.-hole);}}
 {float e=PI-a;c+=vec3(1.,.28,.12)*(.03/(e*e+.02))*.8+vec3(1.,.8,.6)*exp(-e*e*60.)*1.2;}
 return tone(c*.95);}`)

// 🏭 Inside the machine world: a hollow planet of plates, trenches and red light
const machine = () => main(/* glsl */`
float ln(float x,float w){return smoothstep(w,0.,abs(fract(x)-.5)-.5+w);}
vec3 scene(vec3 d){vec3 a=abs(d);float m=max(a.x,max(a.y,a.z));vec3 p=d/m;vec2 u=a.x==m?p.yz:a.y==m?p.xz:p.xy;float face=a.x==m?(d.x>0.?1.:2.):a.y==m?(d.y>0.?3.:4.):(d.z>0.?5.:6.);
 float hgt=0.,glow=0.,edge=0.;vec2 q=u*3.+face*7.;float amp=.5;
 for(int i=0;i<6;i++){vec2 id=floor(q),f=fract(q);float r=h1(vec3(id,face+float(i)*3.));float r2=h1(vec3(id,face+40.+float(i)));if(i>1&&r<.2){q=q.yx*1.7+r;}vec2 e=min(f,1.-f);float ed=min(e.x,e.y);float w=.035;hgt+=amp*r;edge+=amp*smoothstep(w,0.,ed);
  glow+=step(.86,r2)*smoothstep(w*1.6,w*.3,abs(ed-.07))*amp*1.6+step(.965,r2)*smoothstep(.2,.25,ed)*amp*1.1*step(.5,fract(f.x*9.));q=q*2.+id.yx*.37;amp*=.6;}
 float depth=fbm(d*2.2+3.,5);vec3 base=mix(vec3(.016,.017,.022),vec3(.10,.095,.10),hgt*.8)*(.5+depth);base*=1.-edge*.6;
 vec3 L=normalize(vec3(0,.05,-1));float cn=max(dot(d,L),0.);vec3 red=vec3(1.,.09,.035);vec3 c=base*(.5+vec3(1.,.3,.22)*(pow(cn,2.)*2.2+.35));c+=red*glow*(.55+1.6*pow(cn,3.))*smoothstep(.3,.6,depth+.1);
 float ring=abs(d.y);c+=red*.9*smoothstep(.006,.0,abs(ring-.42))*.8+red*.5*smoothstep(.003,.0,abs(ring-.45));
 float mist=fbm(d*3.+vec3(0,fbm(d*4.,4),0),6);c=mix(c,vec3(.17,.02,.012)*(1.+3.*pow(cn,4.)),smoothstep(.5,.9,mist)*.4);c+=vec3(1.,.16,.05)*(.02/(pow(acos(clamp(dot(d,L),-1.,1.)),2.)+.03));c=c*c*.9/(c+.12)+c*.06;return tone(c);}`)

export const panoramas = {
  haven_orbit: nebula({ scale: 1.5, warp: 1.6, dens: .44, cols: ['.05,.13,.34', '.16,.10,.36', '.35,.55,.95'], band: 3.2, axis: [.45, .8, .25], seed: 3, gain: .75, dust: .8, sun: '.62,.2,-.72', sunCol: [1, .78, .55], sunK: 1 }),
  shatterbelt: nebula({ scale: 1.7, warp: 1.9, dens: .46, cols: ['.34,.16,.06', '.05,.20,.24', '1.,.72,.40'], band: 2.2, axis: [-.2, .95, .3], seed: 31, gain: .8, dust: 1.2, sun: '-.5,.32,-.8', sunCol: [1, .7, .42], sunK: 1.3 }),
  kharos_surface: sky({ zen: '.15,.055,.06', hor: '.85,.33,.14', low: '1.1,.52,.24', sunDir: '-.35,.17,-1.', sunCol: '1.,.62,.3', cloud: '1.05,.56,.34', cloudDark: '.26,.085,.07', cover: .5, ridgeCol: '.30,.10,.06', peaks: 1.1, starK: .35, moons: [{ dir: '.75,.42,-.55', r: '.15', col: '.8,.62,.52' }, { dir: '.3,.62,-.9', r: '.045', col: '.75,.7,.7' }] }),
  the_veil: nebula({ scale: 1.25, warp: 2.3, dens: .62, cols: ['.30,.07,.52', '.06,.20,.50', '1.,.42,.85'], seed: 58, gain: .95, dust: 1.1, star: .6, sun: '.2,.35,-.9', sunCol: [.9, .6, 1], sunK: .55 }),
  iron_line: nebula({ scale: 1.6, warp: 2., dens: .47, cols: ['.38,.035,.025', '.16,.03,.07', '1.,.30,.12'], band: 1.3, axis: [.3, .7, -.6], seed: 77, gain: .9, dust: 1.3, sun: '-.7,.15,-.6', sunCol: [1, .42, .25], sunK: .8 }),
  crown_gate: nebula({ scale: 1.45, warp: 2.4, dens: .54, cols: ['.45,.05,.02', '.50,.20,.04', '1.,.66,.25'], seed: 101, gain: .85, dust: 1.4, star: .7, core: { dir: '0.,.06,-1.', col: '1.,.20,.05' } }),
  glasswater: sky({ zen: '.010,.022,.070', hor: '.10,.27,.42', low: '.34,.62,.74', sunDir: '.75,.16,-.55', sunCol: '.75,.92,1.', cloud: '.42,.62,.78', cloudDark: '.035,.07,.13', cover: .27, ridgeCol: '.20,.34,.46', peaks: 1.25, starK: 1.1, aurora: 4.2, moons: [{ dir: '-.52,.50,-.86', r: '.235', col: '.95,.72,.52', band: true, f: '2.5' }, { dir: '.30,.55,-.75', r: '.035', col: '.8,.85,.9' }], ring: { dir: '-.52,.50,-.86', r: '.235', n: '.34,.86,.42', col: '1.,.86,.68' } }),
  sunforge: star(),
  the_between: between(),
  machine_world: machine(),
  haven_dawn: sky({ zen: '.05,.13,.36', hor: '.75,.50,.42', low: '1.25,.72,.42', sunDir: '.1,.09,-1.', sunCol: '1.,.74,.45', cloud: '1.1,.72,.58', cloudDark: '.20,.20,.33', cover: .47, ridgeCol: '.09,.11,.17', peaks: .8, starK: .5, sea: true, moons: [{ dir: '-.8,.5,-.5', r: '.085', col: '.85,.85,.9' }] }),
}

// 🪐 Planet maps. H(d) is height; paint returns colour; lights returns emissive.
const planet = (H, paint, lights = 'vec3 lights(vec3 d,float h){return vec3(0);}') => mode => `${common}
${H}
${paint}
${lights}
void main(){vec2 uv=(gl_FragCoord.xy+off)/res;vec3 d=dirOf(uv);float h=H(d);${mode === 'color' ? 'o=vec4(pow(max(paint(d,h),0.),vec3(1./2.2)),1.);' : mode === 'glow' ? 'o=vec4(pow(max(lights(d,h),0.),vec3(1./2.2)),1.);' : `vec3 e=normalize(cross(vec3(0,1,0),d)+1e-5),n=cross(d,e);float s=.0016;float hx=H(normalize(d+e*s))-H(normalize(d-e*s)),hy=H(normalize(d+n*s))-H(normalize(d-n*s));o=vec4(normalize(vec3(-hx*55.,-hy*55.,1.))*.5+.5,1.);`}}`
const crater = 'float cr(vec3 d,float s){vec3 p=d*s,i=floor(p);float m=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 q=i+vec3(x,y,z),r=h3(q);if(r.x>.5)continue;float R=.25+.5*r.y*r.y;float a=length(p-q-r)/R;m+=a<1.?(a*a-1.)*.5*R:exp(-(a-1.)*6.)*.16*R;}return m;}'
export const planets = {
  haven: { size: 4096, maps: ['color', 'normal', 'glow'], src: planet(
    'float raw(vec3 d){vec3 w=vec3(fbm(d*2.+3.,5),fbm(d*2.+8.,5),fbm(d*2.+13.,5))-.5;return fbm(d*1.7+w*1.1+4.,10)*.8+ridge(d*4.+w,7)*.16;}float H(vec3 d){float h=raw(d);return max(h,.5)*1.2;}',
    `vec3 paint(vec3 d,float hh){float h=raw(d),la=abs(d.y);float e=(h-.5)/.18;vec3 sea=mix(vec3(.004,.02,.07),vec3(.01,.11,.18),smoothstep(-.35,0.,e));float w=fbm(d*6.+2.,6);vec3 land=mix(vec3(.035,.085,.022),vec3(.22,.17,.08),smoothstep(.42,.62,w+la*-.15));land=mix(land,vec3(.13,.11,.095),smoothstep(.35,.7,e));land=mix(land,vec3(.8),smoothstep(.72,.95,e+la*.35));vec3 c=mix(sea,land,smoothstep(0.,.02,e));c=mix(c,vec3(.78,.85,.9),smoothstep(.93,.97,la+(w-.5)*.16));
     vec3 q=d*2.6;vec3 f=vec3(fbm(q+1.,5),fbm(q+6.,5),fbm(q+11.,5))-.5;float cl=fbm(vec3(d.x,d.y*1.8,d.z)*3.2+f*2.6,9);float a=smoothstep(.49,.72,cl);return mix(c*(1.-.4*smoothstep(.46,.62,cl)),vec3(.82),a*.95);}`,
    'vec3 lights(vec3 d,float h){float r=raw(d);float e=(r-.5)/.18;float c=smoothstep(.62,.8,fbm(d*14.,5))+.4*smoothstep(.7,.9,ridge(d*9.,4));float s=step(.8,n3(d*420.))+step(.9,n3(d*800.))*.7;return vec3(1.,.62,.26)*c*s*smoothstep(0.,.03,e)*smoothstep(.6,.3,e)*1.1;}') },
  kharos: { size: 2048, maps: ['color', 'normal'], src: planet(`${crater}float H(vec3 d){float c=ridge(d*2.2+fbm(d*2.,5),6);return fbm(d*2.4,9)*.8+cr(d,7.)*.25+cr(d,18.)*.1-smoothstep(.72,.95,c)*.28;}`,
    'vec3 paint(vec3 d,float h){float k=smoothstep(.2,.75,h);vec3 c=mix(vec3(.12,.028,.016),vec3(.52,.19,.075),k);c=mix(c,vec3(.72,.42,.25),smoothstep(.55,.8,fbm(d*5.+vec3(0,d.y*6.,0),7)));c=mix(c,vec3(.8,.66,.58),smoothstep(.975,.99,abs(d.y)+fbm(d*8.,4)*.06));return c;}') },
  shard: { size: 2048, maps: ['color', 'normal', 'glow'], src: planet(`${crater}float H(vec3 d){return fbm(d*3.,9)*.6+cr(d,5.)*.5+cr(d,13.)*.22+cr(d,32.)*.1;}`,
    'vec3 paint(vec3 d,float h){return mix(vec3(.05,.048,.05),vec3(.36,.33,.31),smoothstep(-.05,.6,h))*(.7+.6*fbm(d*9.,6));}',
    'vec3 lights(vec3 d,float h){float r=ridge(d*1.6+fbm(d*3.,5)*.6,5);return vec3(1.,.28,.05)*pow(smoothstep(.83,.97,r),2.)*1.3;}') },
  giant: { size: 2048, maps: ['color'], src: planet('float H(vec3 d){return 0.;}',
    `vec3 paint(vec3 d,float h){float t=fbm(vec3(d.x*3.,d.y*9.,d.z*3.)+fbm(d*5.,5)*1.4,7);float y=d.y*7.+t*1.1;float b=fbm(vec3(0.,y,3.),5);vec3 c=mix(vec3(.16,.07,.26),vec3(.62,.42,.66),smoothstep(.3,.7,b));c=mix(c,vec3(.85,.62,.55),smoothstep(.55,.8,fbm(vec3(1.,y*2.3,t*2.),4)));vec3 s=normalize(vec3(.6,-.32,.7));float a=length((d-s)*vec3(1.,2.1,1.));c=mix(c,vec3(.7,.25,.3)*(.7+.6*fbm(vec3(a*30.,t*6.,1.),4)),smoothstep(.24,.15,a));return c;}`) },
  ironmoon: { size: 2048, maps: ['color', 'normal', 'glow'], src: planet(`${crater}float H(vec3 d){return fbm(d*3.,8)*.4+cr(d,6.)*.45+cr(d,16.)*.2;}`,
    'vec3 paint(vec3 d,float h){return mix(vec3(.025,.02,.02),vec3(.2,.13,.11),smoothstep(0.,.5,h));}',
    'vec3 lights(vec3 d,float h){vec3 p=d*26.,i=floor(p),f=abs(fract(p)-.5);float g=step(.47,max(f.x,max(f.y,f.z)))*step(.55,h1(i));float city=smoothstep(.52,.64,fbm(d*3.+5.,5));return vec3(1.,.1,.04)*(g*.5+step(.93,n3(d*300.)))*city;}') },
  primeworld: { size: 4096, maps: ['color', 'normal', 'glow'], src: planet(
    'float pl(vec3 d){float s=0.,a=.5;vec3 p=d*6.;for(int i=0;i<6;i++){vec3 c=floor(p);float r=h1(c+float(i)*5.);s+=a*r;p=p*2.+(r<.3?c.zxy*.5:c*.31);a*=.58;}return s;}float H(vec3 d){return pl(d)*.35;}',
    'vec3 paint(vec3 d,float h){float p=h/.35;return mix(vec3(.018,.018,.022),vec3(.16,.145,.145),smoothstep(.3,1.,p))*(.6+.8*fbm(d*5.,6));}',
    'vec3 lights(vec3 d,float h){float r=ridge(d*2.1+fbm(d*2.,4)*.5,4);float v=pow(smoothstep(.78,.96,r),1.6);vec3 p=d*40.,i=floor(p),f=abs(fract(p)-.5);float g=step(.46,max(f.x,max(f.y,f.z)))*step(.72,h1(i));float eq=smoothstep(.016,.008,abs(d.y))+.6*smoothstep(.005,.002,abs(abs(d.y)-.05));return vec3(1.,.11,.035)*(v*1.4+g*.45*smoothstep(.45,.6,fbm(d*4.,4))+eq);}') },
}
