// Range Rush — synthesised sound effects (WebAudio, no audio files).
// Every call is a no-op until the player first clicks (AudioContext needs a gesture).
(function () {
  var ctx = null;
  var master = null;

  function ensure() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch (e) { return false; }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur);
  }

  function noise(dur, vol, lowpass) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    var f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 3000;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  window.RR = window.RR || {};
  RR.Audio = {
    unlock: function () { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    shot: function () { noise(0.09, 0.5, 2500); tone(160, 0.08, 'square', 0.18, 60); },
    hit: function () { tone(880, 0.07, 'sine', 0.25, 1320); },
    pop: function () { tone(520, 0.09, 'triangle', 0.22, 780); },
    hurt: function () { tone(110, 0.25, 'sawtooth', 0.3, 55); noise(0.15, 0.2, 800); },
    reload: function () { tone(300, 0.05, 'square', 0.15); setTimeout(function () { tone(420, 0.05, 'square', 0.15); }, 130); },
    empty: function () { tone(220, 0.05, 'square', 0.12); },
    horn: function () { tone(196, 0.4, 'sawtooth', 0.2, 262); setTimeout(function () { tone(262, 0.4, 'sawtooth', 0.2, 392); }, 180); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, 0.35, 'triangle', 0.25); }, i * 140); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { setTimeout(function () { tone(f, 0.4, 'sawtooth', 0.18); }, i * 160); }); },
    boom: function () { noise(0.35, 0.45, 900); tone(70, 0.3, 'sine', 0.3, 35); }
  };
})();
