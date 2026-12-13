// This transparent layer paints only light, rain, leaves, fish and dust.
// Coordinates refer to the 1672 × 941 architectural plates.
window.Observatory = (() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.querySelector('#weather');
  const c = layer.getContext('2d', { alpha:true });
  const TAU = Math.PI*2;
  const rand = n => (Math.sin(n*719.5+3.7)*8071.3 % 1 + 1) % 1;
  const particles = Array.from({length:230}, (_,n)=>[rand(n),rand(n+345),rand(n+549),rand(n+972)]);
  const noise = t => .6*Math.sin(t*2.31) + .22*Math.sin(t*7.7) + .18*Math.cos(t*9.11);
  const arch = new Path2D('M0 0 V -375 Q 0 -458 96 -505 Q 192 -465 192 -375 V0Z');
  let active='hall', frame=0, last=0, paused=false;

  // Cache the soft falloff of a point source, including its color.
  const glows = new Map();
  function light(x,y,r,color,power){
    if(!glows.has(color)){
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=128;
      const g=sprite.getContext('2d');
      const beam=g.createRadialGradient(64,64,0,64,64,64);
      beam.addColorStop(0,color);beam.addColorStop(.34,color+'81');beam.addColorStop(1,color+'00');
      g.fillStyle=beam;g.fillRect(0,0,128,128);glows.set(color,sprite);
    }
    c.globalAlpha=Math.min(1,Math.max(0,power));
    c.drawImage(glows.get(color),x-r,y-r,2*r,2*r);c.globalAlpha=1;
  }
  function clipWindow(x,y,w,h){
    c.save();c.translate(x,y);c.scale(w/192,h/505);c.clip(arch);
  }
  function spark(x,y,r,alpha){
    c.globalAlpha=Math.min(1,Math.max(0,alpha));
    c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.globalAlpha=1;
  }
  function rain(t){
    c.lineWidth=.95;c.strokeStyle='#cee6fa8a';
    for(let n=0;n<155;n++){
      const [u,v,f,g]=particles[n],y=(v*590+t*(305+f*395))%590-550;
      const x=u*210-7-y*.021;
      c.globalAlpha=.16+.55*g;
      c.beginPath();c.moveTo(x,y);c.lineTo(x-.45,y+4+f*18);c.stroke();
    }
    for(let n=0;n<21;n++){
      const [u,v,f,g]=particles[n],p=(t*(.85+g)+u)%1;
      c.globalAlpha=(1-p)*.7;c.lineWidth=.72;
      c.beginPath();c.ellipse(f*184+5,-1-65*v,1+p*11,p*2,0,0,TAU);c.stroke();
    }
    c.globalAlpha=1;
  }
  function garden(t){
    c.strokeStyle='#ffedd7';
    for(let n=0;n<8;n++){
      const [u,v,f]=particles[n],a=(t*.43+f)%1;
      c.globalAlpha=.33*(1-a);c.lineWidth=1;
      c.beginPath();c.ellipse(59+u*92,-86-v*23,2+24*a,a*3.7,0,0,TAU);c.stroke();
    }
    c.globalAlpha=1;
    for(let n=0;n<13;n++){
      const [u,v,f,g]=particles[n];
      const a=(t*(.085+.047*f)+u)%1;
      const x=133+85*g-116*a+25*Math.sin(12*a+f*6);
      const y=-240+155*a+14*v;
      c.save();c.translate(x,y);c.rotate(a*8+v*5);c.scale(.82*Math.cos(a*16),.63+f*.3);
      c.globalAlpha=Math.min(1,a*8,(1-a)*8)*.86;
      c.fillStyle=n%3?'#db5426':'#ffac56';
      c.beginPath();c.moveTo(0,4);c.lineTo(-5,-1);c.lineTo(-2,-1);c.lineTo(0,-6);c.lineTo(1,0);c.lineTo(4,-1);c.fill();c.restore();
    }
  }
  function sea(t){
    c.globalCompositeOperation='screen';
    for(let n=0;n<4;n++){
      const x=82+n*24+noise(.28*t+n)*10;
      const l=c.createLinearGradient(x,-442,x-64,-99);
      l.addColorStop(0,'#a8f2ff28');l.addColorStop(1,'#5cbbea00');
      c.fillStyle=l;c.beginPath();c.moveTo(x,-462);c.lineTo(x+12,-462);
      c.lineTo(x+17,-80);c.lineTo(x-148+noise(.4*t+n)*25,-80);c.fill();
    }
    for(let n=0;n<55;n++){
      const [u,v,w,g]=particles[n];
      const a=(u+t*(.025+g*.044))%1;
      const x=13+167*v+6*Math.sin(23*a+w*8);
      c.strokeStyle='#ccfdff';c.lineWidth=.65;c.globalAlpha=Math.sin(a*Math.PI)*.67;
      c.beginPath();c.arc(x,-405*a,1.7*w+.3,0,TAU);c.stroke();
    }
    c.globalAlpha=1;
    // A loose school with different depths, body roll and tail beats.
    for(let n=0;n<33;n++){
      const [u,v,w,g]=particles[n];
      const head=(t*14.5+u*108+52)%362-136;
      const x=180-head, y=-136-47*v+14*Math.sin(head*.023-g)+8*Math.cos(t*.6+w);
      const tail=Math.sin(t*7+v*12);
      c.save();c.translate(x,y);c.rotate(-.18+.22*Math.sin(.023*head-g));
      c.scale(.5+.67*w,.52+.41*w);c.globalAlpha=.44+.31*tail*tail;
      c.fillStyle='#80e1ff';c.beginPath();c.moveTo(-6,0);
      c.quadraticCurveTo(-4,-2.5,4,-.25);c.lineTo(7,-2+tail);
      c.lineTo(6.5,1.3+tail);c.lineTo(4,.2);c.quadraticCurveTo(-3,2.5,-6,0);c.fill();
      c.strokeStyle='#fffde7';c.lineWidth=.68;c.beginPath();c.moveTo(-5,-.4);c.lineTo(1,-.99);c.stroke();c.restore();
    }
  }
  function flames(t){
    c.globalCompositeOperation='screen';
    for(const [i,[x,y,h]] of [[1236,730,15],[1278,690,18],[1317,652,25]].entries()){
      const f=noise(4.2*t+i*6),b=noise(6.3*t+i*3);
      light(x,y,h*3.7,'#ffa643',.28+f*.09);
      light(x,y,h*.8,'#ffd57d',.63+b*.16);
      c.save();c.translate(x,y+7);c.rotate(.12*f);c.fillStyle='#fff5c5';c.globalAlpha=.64;c.beginPath();
      c.bezierCurveTo(-5,2,-5,-h*.22,b*2,-h*(1+.19*f));
      c.bezierCurveTo(5,-h*.37,4,2,0,0);c.fill();c.restore();
    }
  }
  function sky(t){
    c.fillStyle='#fff6cf';
    for(let n=0;n<115;n++){
      const [u,v,w,g]=particles[n],x=832+354*Math.cos(TAU*w)*Math.sqrt(u),y=446+354*Math.sin(TAU*w)*Math.sqrt(u);
      const a=.5+.5*Math.sin(t*(.64+2.2*g)+v*10);
      spark(x,y,.35+1.15*v,.1+a*.89);
      if(v>.9)light(x,y,5,'#a0bcff',.4*a);
    }
    const s=(t+10)%16;
    if(s<1.2){
      const x=1003-s*314,y=210+s*183;
      c.globalAlpha=Math.min(.72,s*4,(1.2-s)*3);
      const trail=c.createLinearGradient(x,y,x+75,y-44);
      trail.addColorStop(0,'#fff5ce');trail.addColorStop(1,'#fffcda00');
      c.strokeStyle=trail;c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+75,y-44);c.stroke();c.globalAlpha=1;
    }
  }
  function balcony(t){
    c.globalCompositeOperation='screen';
    for(const [x,y,r] of [[87,253,99],[319,331,80],[441,388,44],[597,175,89],[835,93,146],
      [1077,178,89],[1236,378,52],[1362,330,88],[1592,244,116]]){
      light(x,y,r,'#ffbd65',.13+.088*noise(t*.76+x));
    }
    c.save();
    c.beginPath();
    for(const [x,y,w] of [[685,310,64],[761,269,69],[843,250,67],[922,310,67]])c.rect(x,y,w,498-y);
    c.clip();c.fillStyle='#e5faff';
    for(let n=0;n<58;n++){
      const [u,v,g,q]=particles[n];
      const x=676+325*u,y=241+260*v;
      if(Math.hypot(x-882,y-393)<85)continue;
      spark(x,y,.65+g,.3+.7*Math.sin(t*(1.1+2*q)+v*5)**4);
    }
    const s=(t+3)%7.8;
    if(s<1.25){
      const x=917-182*s,y=263+107*s;
      c.globalAlpha=Math.sin(s/1.25*Math.PI)*.88;
      const streak=c.createLinearGradient(x,y,x+68,y-40);
      streak.addColorStop(0,'#faf6de');streak.addColorStop(1,'#c4e6ff00');
      c.strokeStyle=streak;c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+68,y-40);c.stroke();
    }
    c.restore();
    light(809,663,145,'#67b3ff',.12+.04*noise(t*.65));
  }
  function draw(ms){
    frame=0;if(!c||paused||motion.matches||document.hidden)return;
    frame=requestAnimationFrame(draw);
    if(ms-last<32)return;
    last=ms;
    const t=ms/1000;
    c.clearRect(0,0,1672,941);c.save();
    if(active==='lens'){sky(t);c.restore();return;}
    if(active==='hall'){
      clipWindow(322,591,189,488);rain(t);c.restore();
      clipWindow(563,591,189,482);garden(t);c.restore();
      clipWindow(806,591,192,485);sea(t);c.restore();
      flames(t);
      c.fillStyle='#e7fbff';
      for(let i=0;i<44;i++){
        const [u,v,g,q]=particles[i],a=(t*(.14+.25*g)+q)%1;
        spark(616+400*u+8*Math.sin(q+7*a),695+39*v+a*92,.45+1.4*q,.85*Math.sin(Math.PI*a));
      }
      light(945,789,41,'#ffb83a',.2+noise(t)*.09);
      light(795,808,154,'#7fdaff',.15+.045*noise(.6*t));
    } else if(active==='stair'){
      clipWindow(276,530,146,347);sea(t);c.restore();
      light(296,536,127,'#ff9a38',.17+.05*noise(1.8*t));
    } else if(active==='gallery')balcony(t);
    c.globalCompositeOperation='screen';c.fillStyle='#ffdfa4';
    for(let i=0;i<(active==='shelf'?21:75);i++){
      const [u,v,g,q]=particles[i],a=(t*(.026+.03*g)+v)%1;
      const x=u*1672+noise(.13*t+q*29)*42, y=950-945*a;
      const alpha=(.19+.48*(.5+noise(.66*t+g*16)*.5))*Math.sin(a*Math.PI);
      spark(x,y,.38+q*1.35,alpha);
      if(q>.5)light(x,y,6,'#ffc478',alpha*.56);
    }
    c.restore();
  }
  function refresh(){
    cancelAnimationFrame(frame);frame=0;
    if(c){c.clearRect(0,0,1672,941);if(!motion.matches&&!paused&&!document.hidden)frame=requestAnimationFrame(draw);}
  }
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);

  // A small original, user-initiated soundscape. No audio files or network.
  let ac, master, wind, white, timer, timeIndex=0, audible=false;
  function tone(notes, amplitude, length, offset=0, attack=.018, type='sine'){
    if(!audible)return;
    for(const [i,hz] of notes.entries()){
      const start=ac.currentTime+offset+i*.068;
      const oscillator=ac.createOscillator(), env=ac.createGain();
      oscillator.type=type;oscillator.frequency.value=hz;
      env.gain.setValueAtTime(.0001,start);
      env.gain.exponentialRampToValueAtTime(amplitude/(1+i*.72),start+attack);
      env.gain.exponentialRampToValueAtTime(.0001,start+length);
      oscillator.connect(env).connect(master);
      oscillator.start(start);oscillator.stop(start+length+.02);
    }
  }
  function rustle(hz,volume,duration,offset=0){
    if(!audible)return;
    const start=ac.currentTime+offset,source=ac.createBufferSource(), filter=ac.createBiquadFilter(), gain=ac.createGain();
    source.buffer=white;
    filter.type='bandpass';filter.Q.value=.56;
    filter.frequency.setValueAtTime(hz,start);filter.frequency.exponentialRampToValueAtTime(hz*.45,start+duration);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+.032);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(filter).connect(gain).connect(master);source.start(start,.03);source.stop(start+duration+.03);
  }
  function cue(name,k=0){
    if(!audible)return;
    if(name==='stair'){
      for(let step=0;step<3;step++){rustle(300, .18,.37,step*.24);tone([83+step*8],.035,.22,step*.24,.026,'triangle');}
    }else if(name==='gallery'){
      rustle(275,.13,.39);rustle(312,.096,.45,.28);
      tone([164.81,329.63,493.88],.077,3.44,.15,.29);
    }else if(name==='paper'){
      rustle(2650,.096,.24);rustle(1320,.063,.34,.096);
    }else if(name==='bell'){
      const f=[392,440,493.88,587.33,659.25,783.99,880,987.77,1174.66,1318.51][k%10];
      tone([f,f*2.005],.038,1.22);
    }else if(name==='lens')tone([220,329.63,493.88,739.99],.11,3.2);
    else if(name==='desk')tone([293.66,440,587.33],.11,2.2);
    else if(name==='shelf'){rustle(620,.11,.55);tone([146.83,220],.038,.48);}
    else tone([392,587.33],.058,1.35);
  }
  function chord(){
    const chords=[[110,164.81,220,246.94],[98,146.83,196,293.66],[130.81,196,261.63,329.63],[82.41,123.47,246.94,293.66]];
    const notes=chords[timeIndex++%chords.length];
    if(!ac||!audible)return;
    tone(notes,.061,12,.1,3.5);
    tone([notes[2]*2,notes[3]*2],.019,5.2,2.6,.042);
    tone([notes[1]*3],.015,4.2,5.1,.044);
  }
  async function audio(){
    if(!ac){
      ac=new AudioContext();
      master=ac.createGain();master.gain.value=.001;master.connect(ac.destination);
      white=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
      const a=white.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      wind=ac.createBufferSource();wind.buffer=white;wind.loop=true;
      const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=550;
      const bed=ac.createGain();bed.gain.value=.066;
      wind.connect(low).connect(bed).connect(master);wind.start();
    }
    await ac.resume();
    audible=!audible;
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setTargetAtTime(audible?.53:.0001,ac.currentTime,.07);
    clearInterval(timer);
    if(audible){chord();cue('desk');timer=setInterval(chord,7900);}
    return audible;
  }
  function pageAudio(){
    if(!ac||!audible)return;
    if(document.hidden){void ac.suspend();}else{void ac.resume();}
  }
  document.addEventListener('visibilitychange',pageAudio);
  return {
    set(scene,covered=false){active=scene;paused=covered;refresh();},
    cue, audio, motion, get audible(){return audible;}
  };
})();
