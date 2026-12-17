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
      label.textContent = prize.shortTitle;
      sector.append(photo, label);
      this.disk.append(sector);
    }
    this.hub = document.createElement('div');
    this.hub.className = 'wheel-hub';
    this.hub.textContent = 'HA';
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
