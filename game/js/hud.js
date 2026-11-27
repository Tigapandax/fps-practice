// Range Rush — HUD numbers, banners, overlays.
(function () {
  window.RR = window.RR || {};

  function $(id) { return document.getElementById(id); }

  RR.HUD = {
    init: function () {
      this.scoreNum = $('hud-score-num');
      this.waveEl = $('hud-wave');
      this.timerEl = $('hud-timer');
      this.healthFill = $('hud-health-fill');
      this.healthNum = $('hud-health-num');
      this.ammoNum = $('hud-ammo-num');
      this.hitmarker = $('hitmarker');
      this.banner = $('banner');
      this.vignette = $('vignette');
      this.reloadTip = $('reload-tip');
      this.hud = $('hud');
      this.bannerTimer = null;
    },

    showHud: function (on) { this.hud.classList.toggle('on', !!on); },

    setScore: function (n) { this.scoreNum.textContent = n; },
    setWave: function (w) { this.waveEl.textContent = 'WAVE ' + w + ' / 5'; },
    setTimer: function (seconds) {
      var m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
      this.timerEl.textContent = m + ':' + (s < 10 ? '0' : '') + s;
    },
    setHealth: function (hp) {
      this.healthFill.style.width = hp + '%';
      this.healthFill.style.background = hp > 50
        ? 'linear-gradient(90deg,#37d67a,#a4e34a)'
        : hp > 25 ? 'linear-gradient(90deg,#e8a13a,#ffd75e)' : 'linear-gradient(90deg,#e23b3b,#ff7a5d)';
      this.healthNum.textContent = hp;
    },
    setAmmo: function (n, low) {
      this.ammoNum.textContent = n;
      this.ammoNum.classList.toggle('low', !!low);
    },
    showReload: function (on) { this.reloadTip.classList.toggle('on', !!on); },

    flashHitmarker: function () {
      var self = this;
      this.hitmarker.classList.add('show');
      clearTimeout(this._hmT);
      this._hmT = setTimeout(function () { self.hitmarker.classList.remove('show'); }, 90);
    },
    flashDamage: function () {
      var self = this;
      this.vignette.style.opacity = 1;
      clearTimeout(this._vgT);
      this._vgT = setTimeout(function () { self.vignette.style.opacity = 0; }, 350);
    },

    showBanner: function (text, holdMs) {
      var self = this;
      this.banner.textContent = text;
      this.banner.classList.add('show');
      clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(function () { self.banner.classList.remove('show'); }, holdMs || 2200);
    },

    showOverlay: function (id) {
      ['overlay-start', 'overlay-pause', 'overlay-end'].forEach(function (o) {
        $(o).classList.toggle('hidden', o !== id);
      });
      if (!id) ['overlay-start', 'overlay-pause', 'overlay-end'].forEach(function (o) { $(o).classList.add('hidden'); });
    },

    showEnd: function (win, stats) {
      $('end-title').textContent = win ? 'YOU WIN' : 'GAME OVER';
      $('end-sub').textContent = win ? 'THE RANGE IS CLEAR' : 'THE RANGE WINS THIS TIME';
      $('end-stats').innerHTML =
        'Score <b>' + stats.score + '</b> &nbsp;·&nbsp; Waves cleared <b>' + stats.waves + ' / 5</b><br>' +
        'Accuracy <b>' + stats.accuracy + '%</b> &nbsp;·&nbsp; Time <b>' + stats.time + '</b> &nbsp;·&nbsp; Shots <b>' + stats.shots + '</b>';
      this.showOverlay('overlay-end');
    }
  };
})();
