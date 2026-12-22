// Offline synthesis keeps combat to one short BufferSource per event.
const RATE = 24000;
const clamp = (a, lo = 0, hi = 1) => Math.min(Math.max(a, lo), hi);

// Self-contained so a short-lived Worker can render the bank while the level starts.
function createSynth(SR) {
  const TAU = Math.PI * 2, random = Math.random;
  const sample = t => Math.round(t * SR);
  const white = () => random() * 2 - 1;

  class Clip {
    constructor(seconds) { this.x = new Float32Array(sample(seconds)); }

    // Resonant noise band, with compensation for the width of the pass band.
    noise(start, seconds, gain, hz = 0, q = .8, rise = .001, decay = 5) {
      const first = sample(start), length = Math.min(this.x.length - first, sample(seconds));
      const w = TAU * hz / SR, a = Math.sin(w) / (2*q);
      const b = hz ? Math.sqrt(a / (1+a)) : 1;
      const p = 2 * Math.cos(w) / (1+a), r = (a-1)/(1+a);
      const fade = Math.exp(-decay/length), riseFrames = Math.max(1, sample(rise));
      let i1 = 0, i2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < length; i++) {
        const u = white(), y = hz ? (u-i2)*b + p*y1 + r*y2 : u;
        this.x[i+first] += gain * y * Math.min(1,i/riseFrames);
        i2 = i1; i1 = u; y2 = y1; y1 = y;
        if (i >= riseFrames) gain *= fade;
      }
    }

    // A damped body or metallic partial, with a rapid pitch bend at the attack.
    ring(start, seconds, gain, hz, end = hz, rise = .0006, sweep = .12) {
      const first = sample(start), length = Math.min(this.x.length-first, sample(seconds));
      const change = Math.exp(-1/(length*sweep)), fade = Math.exp(-5.9/length);
      let bend = (hz-end)*TAU/SR, phase = 0;
      const omega = end*TAU/SR, up = Math.max(1, sample(rise));
      for (let i = 0; i < length; i++) {
        this.x[i+first] += gain * Math.sin(phase) * Math.min(1,i/up);
        phase += omega+bend; bend *= change;
        if (i >= up) gain *= fade;
      }
    }

    latch(t, g, factor = 1) {
      this.noise(t, .032, .85*g, 4200*factor, 1.3, .0002);
      this.ring(t, .045, .65*g, 670*factor, 510*factor);
      this.ring(t+.001, .046, .48*g, 2150*factor);
      this.ring(t+.001, .09, .2*g, 5730*factor);
      this.noise(t+.01, .06, .36*g, 950*factor);
    }

    // A strip of rough metal: broad friction with irregular, short contacts.
    scrape(t,d,g,f) {
      this.noise(t,d,g,f,.85,d*.29,2.6);
      this.noise(t,d,g*.57,f*2,1.6,d*.43,3.1);
      for(let j=0;j<12;j++){
        const a=t+d*(j+random())/12;
        this.noise(a,.009,g*(.3+.64*random()),f*(1.2+random()),2,.0005);
      }
    }

    bell(t, f, g, d) {
      this.ring(t, d, g, f, f, .008);
      this.ring(t, d*.85, g*.37, f*2.004);
      this.ring(t, d*.64, g*.18, f*3.01);
      this.ring(t, d*.4, g*.082, f*5.945);
      this.noise(t, .065, g*.29, 2240);
    }

    // Irregular glottal pulses and aspiration drive a bank of changing formants.
    voice(t, duration, amount, high, base) {
      const begin = sample(t), n = Math.min(this.x.length - begin, sample(duration));
      let phase = 0, rasp = 0, jitter = 0, breath = 0, last=0;
      const bands = [
        [410, 430, 106, .63], [975, 600, 135, 1.2],
        [2550, -150, 237, 1.32], [3540, -250, 260, .62]
      ].map(([center, delta, width, mix]) => ({
        center, delta, mix, damping: Math.exp(-Math.PI*width/SR),
        x: 0, y: 0, coeff: 0
      }));
      for (let i=0; i<n; i++) {
        const u = i / n, sec = i / SR;
        const open = (.75+.33*Math.sin(Math.PI*Math.sqrt(u))-.46*u**3) * (.91+.09*Math.sin(23*sec));
        if (i % 72 === 0) {
          for (const band of bands) {
            const f = (band.center + band.delta*open)*(high ? 1.16 : .92);
            band.coeff = 2*band.damping*Math.cos(TAU*f/SR);
          }
          jitter = .65*jitter + .079*white();
        }
        const pitch = base * (high ? 1.27+.14*Math.sin(u*Math.PI*2)-.46*u*u*u : 1.35-.52*u*u);
        phase += pitch * (1 + jitter + .047*Math.sin(73*sec)) / SR;
        const frac = phase % 1, growl = Math.sin(phase*Math.PI);
        rasp += .043 * (white()-rasp);
        const reed = frac < .32 ? Math.sin(frac*9.817) : 0;
        const src = (reed-.21) * (1+.55*growl+2*rasp) + white()*(high ? .25 : .27);
        breath += .08*(src-breath);
        let value = .22*breath+.017*growl;
        for (const b of bands) {
          const out = b.coeff*b.x - b.damping*b.damping*b.y + (1-b.damping)*src;
          b.y = b.x; b.x = out; value += b.mix*out;
        }
        last+=.034*(value-last);
        value=1.90*(value-last);
        const env = Math.min(1,u*21,(1-u)*3) * (.73+.16*Math.sin(78*sec)+.10*Math.sin(33*sec));
        this.x[i+begin] += amount*env*value;
      }
    }

    // Crossfade a short tail over the beginning before repeating a room bed.
    finish(level = 1, drive = 1, loop = 0) {
      const overlap = sample(loop), n = this.x.length - overlap;
      const data = this.x.subarray(0, n);
      for (let i=0; i<overlap; i++) {
        const a = i/overlap;
        data[i] = data[i]*Math.sqrt(a) + this.x[n+i]*Math.sqrt(1-a);
      }
      for (let i=0; i<n; i++) {
        const v = data[i]*drive;
        data[i] = level*v/Math.sqrt(1+v*v) * (loop ? 1 : Math.min(1,(n-i)/360));
      }
      return data;
    }
  }

  function shot(kind) {
    const heavy=kind==='shotgun', distant=kind==='ally';
    const s=new Clip(heavy ? 1.04 : distant ? .48 : .64);
    const f=(heavy?.74:distant?.87:1)*(.96+.08*random());
    // Breech, pressure wave and muzzle crack. A rifle is much drier at the ear.
    if(!distant)s.latch(0,.32,1.14);
    s.noise(.001,heavy?.087:.032,distant?.32:1.17,3940*f,.71,.00013);
    s.noise(.002,heavy?.169:.093,1.19,1210*f,.76,.00036);
    s.ring(.002,.137/f,1.28,359*f,104*f,.00034,.051);
    s.noise(.003,heavy?.44:.235,1.06,237*f,.87,.0013);
    s.ring(.005,heavy?.43:.225,heavy?1.12:.83,149*f,68*f,.002,.14);
    for(let i=0;i<5;i++){
      const t=.006+(.004+random()*.004)*i;
      s.noise(t,.052,.51/(1+i*.34),f*(640+random()*2300),1.2,.0003);
    }
    // Scatter the initial reflections so consecutive shots don't phase-lock.
    for(let i=0;i<7;i++){
      const t=.029+i*.019+random()*.012, g=.19/(1+i*.32);
      s.noise(t,.247/f,g,520*f,.79,.004);
      s.noise(t,.128/f,.64*g,1520*f,.82,.002);
    }
    if(heavy){
      s.noise(.032,.94,.26,190,.97,.027);
      s.noise(.018,.62,.15,730,1.32,.012);
      // The pump is triggered independently by the weapon animation.
    }else if(!distant){
      s.latch(.031,.21,.78);
      s.latch(.062,.19,1.17);
      s.ring(.066,.136,.061,3556,3511);
      s.noise(.032,.54,.129,372,1.1,.023);
    }
    return s.finish(distant?.35:heavy?.89:.78,heavy?1.22:1.07);
  }

  function handling(type){
    const s=new Clip(type==='pump'?.43:type==='land'?.51:type==='selector'?.114:.31);
    switch(type){
      case 'land':
        for(const t of [0,.061]){
          s.ring(t,.283,.37,199,62,.002,.107);
          s.noise(t,.317,.41,141,.74,.008);
          s.noise(t,.14,.19,660,.68,.006);
        }
        s.scrape(.051,.221,.093,1570);
        s.latch(.112,.12,.67);
        s.latch(.16,.071,1.18);
        break;
      case 'gear':
        s.noise(0,.216,.075,552,.66,.056);
        s.scrape(.017,.178,.071,1360);
        s.latch(.085,.089,.67);
        s.latch(.139,.059,1.21);
        break;
      case 'magout':
        s.latch(0,.27,1.14);
        s.scrape(.019,.164,.134,1300);
        s.ring(.063,.141,.139,432,319);
        s.latch(.126,.26,.66);
        s.noise(.152,.137,.117,533,.88,.009);
        break;
      case 'magin':
        s.scrape(0,.089,.12,934);
        s.latch(.065,.387,.71);
        s.ring(.066,.161,.317,243,133);
        s.noise(.069,.143,.29,383,.97);
        s.latch(.092,.212,1.21);
        s.latch(.117,.109,1.06);
        break;
      case 'bolt':
        s.latch(0,.224,1.23);
        s.scrape(.013,.073,.19,2270);
        s.latch(.064,.46,.81);
        s.ring(.065,.107,.234,406,253);
        s.latch(.085,.23,1.37);
        s.ring(.09,.132,.061,3040,2958);
        break;
      case 'shell':
        s.noise(0,.127,.127,821,1.06,.026);
        s.scrape(.027,.12,.107,2260);
        s.latch(.107,.218,1.24);
        s.ring(.11,.086,.094,3640,3648);
        s.latch(.144,.343,.78);
        s.ring(.149,.139,.17,491,314);
        break;
      case 'pump':
        s.latch(0,.25,.85);
        s.scrape(.016,.118,.198,1730);
        s.latch(.115,.387,.61);
        s.ring(.116,.134,.242,343,187);
        s.latch(.143,.17,1.28);
        s.scrape(.18,.132,.202,1270);
        s.latch(.297,.468,.75);
        s.ring(.299,.127,.27,317,158);
        s.latch(.313,.271,1.08);
        break;
      case 'switch':
        s.noise(0,.22,.139,523,.76,.063);
        s.scrape(.036,.192,.09,1807);
        s.latch(.143,.236,.59);
        s.latch(.194,.161,1.01);
        s.ring(.192,.116,.146,349,173);
        break;
      case 'selector':
        s.latch(0,.26,1.16);
        s.latch(.029,.16,.94);
        break;
      case 'impact':
        s.noise(0,.104,.47,1350,.88,.00031);
        s.noise(.001,.172,.27,286,1.12);
        s.ring(.003,.082,.23,1380,760);
        for(let i=0;i<13;i++){
          const t=.009+random()**2*.21;
          s.noise(t,.023,.159*random(),2640+random()*2400,1.16);
          s.ring(t,.036,.124*random(),3520,1030+random()*2000);
        }
        break;
    }
    return s.finish(type==='impact'?.59:.78);
  }

  function weather(type) {
    if (type==='rain') {
      const s = new Clip(6.9);
      s.noise(0,6.9,.014,365,.72,0,0);
      s.noise(0,6.9,.014,1710,.66,0,0);
      s.noise(0,6.9,.009,5330,.9,0,0);
      for(let i=0;i<930;i++){
        const t=random()*6.87, f=570+3600*random(), g=.045*Math.pow(random(),3);
        s.noise(t,.012+.042*random(),g,f,2.3,.0004);
        s.ring(t,.023,g*.68,f*.49,f*.91);
      }
      return s.finish(1,1,.33);
    }
    const s = new Clip(4.55);
    for (const [t,g] of [[0,.22],[.18,.54],[.44,.29],[.85,.35],[1.47,.22],[2,.17]]) {
      s.noise(t, 1.2, g*.27, 318, .68, .032);
      s.noise(t, 2.4, g, 61, 1.31, .11);
      s.noise(t, 1.7, g*.44, 129, .92, .07);
    }
    return s.finish(.55);
  }

  function ambience(type) {
    if (type==='drone') {
      const s = new Clip(12.4);
      // Uneven bow pressure. Pairs of nearly unison strings slowly beat.
      for (const [hz,g] of [[48.97,.027],[73.5,.013],[73.78,.01],[98.44,.008],
                            [146.94,.008],[155.63,.004],[294.1,.003],[393,.0017]]) {
        let p = TAU*random(), a = TAU*random(), b = TAU*random();
        const omega = TAU*hz/SR, da = TAU*(.09+.17*random())/SR;
        for(let i=0;i<s.x.length;i++) {
          s.x[i] += g*Math.sin(p)*(.72+.28*Math.sin(a));
          p += omega*(1+.0017*Math.sin(b)); a+=da; b+=.00099;
        }
      }
      s.noise(0,12.4,.01,192,12,0,0);
      s.noise(0,12.4,.004,553,20,0,0);
      s.bell(3.3, 440, .009, 4.2);
      s.bell(4.2, 415.3, .008, 5);
      return s.finish(1,1,.63);
    }
    const s = new Clip(8);
    // 120 bpm. Muted toms and a double pulse carry the threat layer.
    for (let j=0;j<16;j++) {
      const t = j*.5, g = j%4===0 ? 1 : j%2===0 ? .65 : .30;
      s.ring(t,.48,.14*g,122,49,.007,.061);
      s.noise(t,.23,.056*g,211,1.7,.007);
      s.ring(t+.173,.28,.086*g,128,65,.01,.09);
      s.noise(t+.176,.16,.029*g,431,1.6,.004);
      const f = [98,98,103.83,92.5][j>>2];
      for(let k=1;k<=5;k++){
        s.ring(t,.44,.05/k,f*k*1.012,f*k,.016);
        s.ring(t+.252,.23,.025/k,f*k*.991,f*k,.012);
      }
      if (j%4===3) {
        s.noise(t+.27,.21,.028,2600,2,.055);
        s.ring(t+.31,.16,.043,248,135);
      }
    }
    return s.finish();
  }

  function cue(type) {
    const s = new Clip(3.9);
    if (type==='horde') {
      s.ring(0,1.52,.73,113,43,.036);
      s.noise(.04,1.7,.36,100,1.25,.058);
      s.noise(0,1.3,.17,701,1.14,.18);
      for(const f of [73.4,77.78,146.9,155.56,220]) {
        for(let k=1;k<6;k++) s.ring(0,3.35,.175/k,f*k*1.14,f*k*.93,.26,.4);
      }
      s.voice(.38,1.48,.54,true,228);
      s.voice(.67,1.26,.72,false,112);
      s.voice(1.23,1.4,.51,true,171);
    } else {
      const won = type==='win';
      const notes = won ? [196,293.66,392,493.88,587.33] : [293.66,277.18,196,155.56,146.83];
      for (const [i,f] of notes.entries()) {
        const t = i*(won ? .21 : .33);
        s.bell(t,f,.115,2.4);
        s.ring(t,2.38,.128, f*.501,f*.5,.15);
        s.ring(t,2.56,.096, f*.997,f,.27);
        s.noise(t,.58,.042,f,9,.05);
      }
      s.noise(0, 3.8, .15, 120, 1, .26);
      s.ring(0, 3.78, .32, 86, won ? 49 : 36.7, .16);
      if (!won) s.ring(.31, 3, .12, 76.5, 69.3, .36);
    }
    return s.finish(.83);
  }

  function effect(type) {
    switch (type) {
      case 'rifle': case 'rifleB': case 'rifleC': case 'shotgun': case 'ally': return shot(type);
      case 'land': case 'gear': case 'magout': case 'magin': case 'bolt':
      case 'shell': case 'pump': case 'switch': case 'selector': case 'impact':
        return handling(type);
      case 'rain': case 'thunder': return weather(type);
      case 'drone': case 'pulse': return ambience(type);
      case 'horde': case 'win': case 'lose': return cue(type);
      case 'scream': case 'growl': {
        const high=type==='scream', s=new Clip(high ? 1.37 : 1.02);
        s.noise(0,.24,.15,1102,1.8,.063);
        s.voice(.04, high?1.18:.87, 1.7, high, high?265:93);
        s.voice(.077, high ? .94 : .68, .83,false,high?157:71);
        return s.finish(high ? .46 : .42,1.26);
      }
      case 'step': {
        const s=new Clip(.37);
        s.ring(0,.18,.16,147,68,.006);
        s.noise(0,.22,.26,169,.93,.009);
        s.noise(.024,.23,.067,870,.77,.017);
        s.noise(.047,.28,.067,2530,.75,.026);
        for(let i=0;i<32;i++) {
          const t=.014+random()**2*.16, f=560+random()*1680;
          s.ring(t,.009+random()*.026,.062*random(),f,f*1.32);
          s.noise(t,.012,.12*random(),3800,1.54);
        }
        return s.finish(.68);
      }
      case 'hurt': case 'hit': case 'head': {
        const hurt=type==='hurt', head=type==='head', s=new Clip(hurt ? .66 : .37);
        s.noise(0,.105,.72,580,.81);
        s.ring(0,.21,.61,246,72);
        s.noise(.004,.22,.45,157,.9);
        for(let i=0;i<(head?23:11);i++){
          const t=.01+random()**2*.174, f=110+random()*1500;
          s.noise(t,.024,.34,1500+random()*3100,.87,.0002);
          s.ring(t,.038,.36,f,f*.41);
        }
        if(head) {
          s.ring(.007,.16,.36,1670,1320);
          s.ring(.008,.18,.21,3040,2840);
        }
        if(hurt){
          s.ring(.007,.61,.54,114,42);
          s.ring(.007,.13,.21,291,150);;
          s.noise(.004,.35,.22,914,2.2,.018);
          s.noise(.006,.32,.11,2010,2.6,.012);
        }
        return s.finish(hurt ? .88 : head ? .74 : .59);
      }
      case 'reload': {
        const s=new Clip(1.43);
        s.latch(0,.34); s.latch(.064,.25,.75);
        s.noise(.076,.29,.11,1670,.9,.023);
        s.noise(.33,.36,.079,1160,.76,.088);
        s.latch(.58,.43,.76); s.ring(.582,.17,.31,241,142);
        s.latch(.613,.24,1.1);
        s.latch(.974,.22,1.41);
        s.noise(.986,.156,.22,2100,1.4,.021);
        s.latch(1.067,.5,.85); s.latch(1.093,.21,.94);
        return s.finish(.83);
      }
      case 'empty': case 'click': {
        const s=new Clip(.14);
        s.latch(0,.46,type==='empty'?1.1:.72);
        if(type==='empty') s.latch(.043,.17,1.35);
        return s.finish(.67);
      }
      case 'pickup': {
        const s=new Clip(.64);
        s.latch(0,.25,1.29);
        s.bell(.014,784,.114,.32);
        s.bell(.097,1174.66,.105,.51);
        return s.finish();
      }
      case 'heal': {
        const s=new Clip(1.65);
        s.noise(.005,.47,.12,3230,.95,.082);
        s.noise(.12,.34,.089,870,1.58,.059);
        s.bell(.16,392,.115,1.41);
        s.bell(.32,493.88,.089,1.3);
        s.bell(.53,587.33,.085,1.07);
        return s.finish();
      }
    }
  }

  return effect;
}

const effect = createSynth(RATE);
const intervals = {ally:.032, growl:.24, scream:.33, step:.107, hurt:.08,
  land:.15, gear:.1, magout:.14, magin:.14, bolt:.09, shell:.14, pump:.24,
  switch:.1, selector:.08, impact:.049,
  hit:.034, head:.041, empty:.14, thunder:3, rifle:.033, shotgun:.16, horde:1.2};
const fixedPitch = new Set(['win','lose','pickup','heal','horde','reload']);
const loops = new Set(['rain','drone','pulse']);
const shots = ['rifle','rifleB','rifleC'];
// Left/right early arrivals, filtered return level, high cut and feedback.
const spaces = [
  [.093,.157,.109,2210,.19], // waterfront
  [.039,.067,.17,3150,.46],  // platform
  [.022,.047,.141,3940,.37], // hospital
  [.126,.193,.064,1760,.12]  // headland
];

export class Soundscape {
  constructor() {
    this.samples = new Map();this.location=0;this.rainFX=[];
    this.returns=[];this.shotIndex=0;
    this.last = Object.create(null);
    this.voiceCount = 0;
    this.dubLevel=.9;
    this.bank=globalThis.sonMedia?.voices||{};
    this.clips=new Map();
    this.speaking=null;
    this.volume = .9;
    this.threat = 0;
    this.paused = false;
  }

  unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if(!Context) return;
    if(!this.ctx) {
      try { this.ctx = new Context({latencyHint:'interactive'}); }
      catch { return; }
      const c=this.ctx;
      this.master=c.createGain();
      this.master.gain.value=this.volume;
      // Only shave the rare coincident peaks of a voice and several shots.
      const pad=c.createGain(), ceiling=c.createWaveShaper();
      pad.gain.value=.5;
      ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
        const v=i/1024-2, a=Math.abs(v);
        return a<.84?v:Math.sign(v)*(.84+.14*Math.tanh((a-.84)/.14));
      });
      this.master.connect(pad).connect(ceiling).connect(c.destination);
      this.dub=c.createGain();
      this.dub.gain.value=this.dubLevel;
      this.dub.connect(this.master);
      // Soft ceiling keeps overlapping bursts, radio cues and thunder in range.
      const limiter=c.createWaveShaper();
      limiter.curve=Float32Array.from({length:4097},(_,i)=>{
        const v=(i/2048-1)*4;
        return v/Math.sqrt(1+v*v);
      });
      this.mix=c.createGain();
      this.mix.gain.value=.25;
      const highpass=c.createBiquadFilter();
      highpass.type='highpass';
      highpass.frequency.value=28;
      this.mix.connect(highpass).connect(limiter).connect(this.master);
      this.events=c.createGain();
      this.events.connect(this.mix);
      this.intensity=c.createGain();
      this.intensity.gain.value=this.threat;
      this.intensity.connect(this.mix);
      // Two shared reflection paths, never instantiated per shot.
      for(const pan of [-.83,.72]) {
        const tap=c.createDelay(.25), filter=c.createBiquadFilter(), gain=c.createGain();
        const speaker=c.createStereoPanner(), send=c.createGain();
        filter.type='lowpass';filter.Q.value=-3;
        speaker.pan.value=pan;
        this.events.connect(tap).connect(filter).connect(gain).connect(speaker).connect(this.mix);
        filter.connect(send).connect(tap);
        this.returns.push({tap,filter,gain,send});
      }
      this.setLocation(this.location);
      this._prepare();
    }
    this.pause(false);
  }

  _buffer(type, rendered) {
    if (!this.samples.has(type)) {
      const data=rendered || effect(type);
      if(!data) return;
      const buf=this.ctx.createBuffer(1,data.length,RATE);
      buf.copyToChannel(data,0);
      this.samples.set(type,buf);
    }
    return this.samples.get(type);
  }

  _prepare() {
    // The game can play any sound immediately, even while others are rendering.
    const c=this.ctx;
    const queue=['rifle','rain','step','ally','hit','growl','shotgun','head','hurt','reload',
                 'rifleB','rifleC','land','gear','magout','magin','bolt','shell','pump','switch','selector','impact',
                 'scream','thunder','horde','drone','pulse','win','lose','pickup','heal','empty','click'];
    const warm=(rendered)=>{
      if(c.state==='closed') return;
      const type=queue.shift(), buf=this._buffer(type,rendered);
      if(loops.has(type)) {
        const rain=type==='rain', target=type==='pulse'?this.intensity:this.mix;
        for(const pan of (rain?[-.84,.84]:[0])){
          const loop=c.createBufferSource(), panner=c.createStereoPanner(), volume=c.createGain();
          loop.buffer=buf; loop.loop=true;
          panner.pan.value=pan;
          const now=c.currentTime;
          volume.gain.setValueAtTime(0,now);
          if(rain)this.rainFX.push(volume)
          volume.gain.linearRampToValueAtTime(rain ? [.79,.11,.055,.25][this.location] : 1, now+(rain ? .45 : 1.3));
          loop.connect(panner).connect(volume).connect(target);
          loop.start(now,pan>0?2.91:0);
        }
      }
    };
    const fallback=()=>{
      if(!queue.length || c.state==='closed') return;
      warm();
      setTimeout(fallback,53);
    };
    let url;
    try {
      const source='const render=('+createSynth.toString()+')('+RATE+');'+
        'self.onmessage=({data})=>{for(const type of data){'+
        'const x=render(type);self.postMessage(x,[x.buffer])}}';
      url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      const worker=new Worker(url);
      worker.onmessage=({data})=>{
        warm(data);
        if(!queue.length || c.state==='closed') worker.terminate();
      };
      worker.onerror=e=>{
        e.preventDefault();
        worker.terminate();
        setTimeout(fallback,0);
      };
      worker.postMessage(queue);
    } catch {
      setTimeout(fallback,0);
    } finally {
      if(url) URL.revokeObjectURL(url);
    }
    const thunder=()=>{
      if(c.state==='closed') return;
      if(!this.paused&&!this.location) this.play('thunder',(Math.random()*2-1)*.64,.52+Math.random()*.22);
      setTimeout(thunder,14500+Math.random()*24000);
    };
    setTimeout(thunder,6100+Math.random()*4300);
  }

  setDub(level) {
    this.dubLevel=clamp(level);
    if(this.dub){
      this.dub.gain.setTargetAtTime(this.dubLevel,this.ctx.currentTime,.015);
      this._duck();
    }
  }

  _duck(){
    if(!this.mix)return;
    const speaking=this.speaking?.source&&this.dubLevel>0;
    this.mix.gain.setTargetAtTime(speaking?.112:.25,this.ctx.currentTime,speaking?.042:.22);
  }

  decode(line){
    const item=this.bank[line];
    if(!this.clips.has(line)){
      const raw=atob(item.mp3), bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      this.clips.set(line,this.ctx.decodeAudioData(bytes.buffer));
    }
    return this.clips.get(line);
  }

  speak(line){
    const clip=this.bank[line],c=this.ctx;
    if(!clip||!c)return;
    this.stopVoice();
    const cue=this.speaking={name:clip.name,line};
    this.decode(line).then(buffer=>{
      if(this.speaking!==cue)return;
      const source=cue.source=c.createBufferSource();
      source.buffer=buffer;
      source.connect(this.dub);
      source.onended=()=>{
        source.disconnect();
        if(this.speaking===cue){this.speaking=null;this._duck()}
      };
      this._duck();
      cue.start=c.currentTime+.065;
      source.start(cue.start);
    }).catch(error=>{
      this.clips.delete(line);
      if(this.speaking===cue)this.stopVoice();
      console.warn('Ses kaydı açılamadı',line,error);
    });
  }

  stopVoice(){
    const cue=this.speaking;
    if(!cue)return;
    this.speaking=null;
    cue.source?.stop();
    this._duck();
  }

  // Sample the decoded waveform near the audio playhead, including silent gaps.
  mouth(name){
    const cue=this.speaking;
    if(!name||cue?.name!==name||!cue.source)return 0;
    const buffer=cue.source.buffer, samples=buffer.getChannelData(0);
    const i=Math.floor((this.ctx.currentTime-cue.start)*buffer.sampleRate);
    if(i<0||i>=samples.length)return 0;
    let sum=0;
    const lo=Math.max(0,i-720),hi=Math.min(samples.length,i+1220);
    for(let k=lo;k<hi;k+=12)sum+=samples[k]**2;
    return clamp(4.5*Math.sqrt(sum*12/(hi-lo))-.045);
  }

  setLocation(n){
    this.location=n
    for(let g of this.rainFX)g.gain.setTargetAtTime([.79,.11,.055,.25][n],this.ctx.currentTime,.28)
    const room=spaces[n]||spaces[0];
    this.returns.forEach(({tap,gain,filter,send},i)=>{
      tap.delayTime.value=room[i];
      gain.gain.value=room[2];
      filter.frequency.value=room[3];
      send.gain.value=room[4];
    });
  }
  radio(){
    if(!this.ctx||this.paused)return
    this.play('click',0,.33)
    this.tone(864,.13,.056,0,'sine')
    this.tone(1220,.11,.037,.13,'sine')
  }
  tone(hz,duration,level,delay=0,type='sine'){
    if(!this.ctx||this.paused)return
    let c=this.ctx,osc=c.createOscillator(),env=c.createGain(),t=c.currentTime+delay
    osc.type=type;osc.frequency.value=hz
    env.gain.setValueAtTime(.0001,t)
    env.gain.exponentialRampToValueAtTime(level,t+Math.min(.43,duration*.2))
    env.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(env);env.connect(this.mix);osc.start(t);osc.stop(t+duration+.01)
    osc.onended=()=>{osc.disconnect();env.disconnect()}
  }
  score(ch,beat){
    let hz=[110,82.41,98,123.47,146.83][ch]||110
    for(let [i,k] of [1,.5,1.498,beat===1?1.12:1.1892,2,2.997].entries())
     this.tone(hz*k,5.6,i<2?.095:.036,i*.115,i===1?'triangle':'sine')
    this.radio()
  }
  pause(paused) {
    this.paused=!!paused;
    const c=this.ctx;
    if(!c || c.state==='closed') return;
    if(paused) c.suspend().catch(()=>{});
    else c.resume().catch(()=>{});
  }

  setThreat(value) {
    const t=clamp(value||0);
    if(Math.abs(t-this.threat)<.014 && t!==0 && t!==1) return;
    if(t===this.threat) return;
    this.threat=t;
    if(this.intensity) this.intensity.gain.setTargetAtTime(t, this.ctx.currentTime, .38);
  }

  setVolume(value) {
    this.volume=clamp(value||0);
    if(this.master) this.master.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.018);
  }

  play(type,pan=0,volume=1) {
    const c=this.ctx;
    if(!c || this.paused || volume<=0 || c.state==='closed') return;
    if(this.voiceCount>36 && !['rifle','shotgun','hurt','win','lose','horde'].includes(type)) return;
    const now=c.currentTime;
    if(now-this.last[type]<(intervals[type] || .02)) return;
    const clip=type==='rifle'?shots[this.shotIndex++%shots.length]:type;
    const buf=this._buffer(clip);
    if(!buf) return;
    this.last[type]=now;
    const source=c.createBufferSource(), pos=c.createStereoPanner(), gain=c.createGain();
    source.buffer=buf;
    if(!fixedPitch.has(type)) {
      const range=type==='growl'||type==='scream'||type==='step'? .16:.058;
      source.playbackRate.value=1+range*(Math.random()*2-1);
    }
    pos.pan.value=clamp(pan||0,-1,1);
    gain.gain.value=clamp(volume,0,2);
    source.connect(gain).connect(pos).connect(this.events);
    this.voiceCount++;
    source.onended=()=>{
      this.voiceCount--;
      source.disconnect(); pos.disconnect(); gain.disconnect();
    };
    source.start();
  }
}
