class PrizeWheel {
  constructor(frame, prizes) {
    this.frame = frame;
    this.prizes = prizes;
    this.disk = document.createElement('div');
    this.disk.className = 'wheel-disk';
    for (const [i, prize] of prizes.entries()) {
      const sector = document.createElement('div');
      sector.className = 'wheel-sector';
      sector.style.setProperty('--angle', i * 90 + 'deg');
      const photo = new Image();
      photo.src = prize.image;
      photo.alt = prize.title;
      const label = document.createElement('strong');
      const titles = {
        week: ['НЕДЕЛЯ', 'ОТДЫХА'],
        spa: ['SPA', 'НА ДВОИХ'],
        retro: ['РЕТРО-', 'АВТОМОБИЛЬ'],
        bavarian: ['БАВАРСКИЙ', 'ВЕЧЕР']
      };
      for (const line of titles[prize.id] || [prize.title]) {
        const text = document.createElement('span');
        text.textContent = line;
        label.append(text);
      }
      const content = document.createElement('div');
      content.className = 'wheel-prize-content';
      content.append(photo, label);
      sector.append(content);
      this.disk.append(sector);
    }
    this.hub = document.createElement('div');
    this.hub.className = 'wheel-hub';
    this.hub.setAttribute('aria-hidden','true');
    frame.replaceChildren(this.disk, this.hub);
    this.result = document.createElement('div');
    this.result.className = 'wheel-finale';
    document.getElementById('result-panel').prepend(this.result);
    this.angle = 0;
  }
  isSpinning() { return Boolean(this.spinning); }
  startIdle() {
    this.idle = this.disk.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}], {duration:45000,iterations:Infinity});
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.idle.pause();
  }
  buildIdleTrack() {
    document.body.classList.remove('wheel-won');
    this.motion?.cancel();
    this.result.replaceChildren();
  }
  async spinTo(prize, duration) {
    this.spinning = true;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) { this.audio ||= new Audio(); this.audio.resume().catch(()=>{}); }
    } catch {}
    const start = (this.idle.currentTime || 0) % 45000 / 45000 * 360;
    this.idle.cancel();
    const target = 360 * 8 - this.prizes.indexOf(prize) * 90;
    this.motion = this.disk.animate([{transform:'rotate('+start+'deg)'},{transform:'rotate('+target+'deg)'}],
      {duration,easing:'cubic-bezier(.12,.62,.16,1)',fill:'forwards'});
    await this.motion.finished;
    this.spinning = false;
    return this.hub;
  }
  reveal(prize, sound) {
    this.result.dataset.prize = prize.id;
    const photo = new Image();
    photo.src = prize.image;
    photo.alt = prize.title;
    this.result.replaceChildren(photo);
    document.body.classList.add('wheel-won');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let i = 0; i < 42; i++) {
        const spark = document.createElement('i');
        spark.className = 'win-spark';
        spark.style.left = (i % 2 ? 83 : 17) + '%';
        spark.style.background = ['#ffd779','#8ff9eb','#fff4d3'][i%3];
        this.result.append(spark);
        const angle = i * 2.4;
        const distance = 45 + i % 11 * 14;
        spark.animate([{opacity:0},{opacity:1,offset:.12},{opacity:0,transform:'translate('+Math.cos(angle)*distance+'px,'+(Math.sin(angle)*distance+40)+'px) scale(.35)'}],
          {duration:1050,delay:(i%2)*420+(i%3)*90,easing:'ease-out',fill:'both'}).finished.then(()=>spark.remove());
      }
    }
    this.result.parentElement.scrollIntoView({block:'center',behavior:'smooth'});
    if (!sound || !this.audio) return;
    const notes = {spa:[830,1245,1660],retro:[66,92,140],bavarian:[990,1485,1980],week:[180,270,360]};
    notes[prize.id].forEach((freq,i)=>{
      const t = this.audio.currentTime + i * .19;
      const osc = this.audio.createOscillator(), gain = this.audio.createGain();
      osc.type = prize.id === 'retro' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq,t);
      osc.frequency.exponentialRampToValueAtTime(freq*(prize.id==='retro'?1.7:.78),t+.7);
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.exponentialRampToValueAtTime(.075,t+.025);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.9);
      osc.connect(gain).connect(this.audio.destination); osc.start(t); osc.stop(t+.91);
    });
  }
}
