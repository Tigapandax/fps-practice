// Range Rush — game state machine, main loop, wave director.
(function () {
  window.RR = window.RR || {};

  RR.Game = {
    state: 'title',   // title | playing | paused | over
    score: 0,
    wave: 1,
    elapsed: 0,
    intermission: 0,  // seconds until the next wave starts
    won: false,

    init: function () {
      var container = document.getElementById('game');
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 300);
      this.scene.add(this.camera);

      var built = RR.World.build(this.scene);
      RR.Targets.init(this.scene, RR.World.STANDS);
      RR.Player.init(this.camera, built.colliders);
      RR.HUD.init();

      var self = this;
      RR.Player.bind(this.renderer.domElement, {
        onScore: function (pts, label) { self.score += pts; RR.HUD.setScore(self.score); if (label) RR.HUD.showBanner(label, 700); },
        onHitmarker: function () { RR.HUD.flashHitmarker(); },
        onAmmo: function () { RR.HUD.setAmmo(RR.Player.ammo, RR.Player.ammo <= 3); },
        onReload: function (on) { RR.HUD.showReload(on); },
        onDamage: function () { RR.HUD.setHealth(RR.Player.health); RR.HUD.flashDamage(); },
        onDeath: function () { self.endGame(false); },
        onPause: function () { self.pauseGame(); }
      });

      document.getElementById('btn-start').addEventListener('click', function () { self.startGame(); });
      document.getElementById('btn-resume').addEventListener('click', function () { self.resumeGame(); });
      document.getElementById('btn-restart').addEventListener('click', function () { self.startGame(); });
      window.addEventListener('resize', function () { self.onResize(); });

      // Title backdrop: a few boards up so the start screen has a live yard behind it.
      RR.Targets.startWave(1);
      RR.HUD.setScore(0); RR.HUD.setWave(1); RR.HUD.setTimer(0);
      RR.HUD.setHealth(100); RR.HUD.setAmmo(12, false);

      this.clock = new THREE.Clock();
      this.loop();
    },

    onResize: function () {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    },

    startGame: function () {
      RR.Audio.unlock();
      RR.Targets.clearAll();
      RR.Player.reset();
      this.score = 0; this.wave = 1; this.elapsed = 0; this.won = false;
      this.intermission = 0;
      RR.HUD.setScore(0); RR.HUD.setWave(1); RR.HUD.setTimer(0);
      RR.HUD.setHealth(100); RR.HUD.setAmmo(12, false);
      RR.HUD.showOverlay(null);
      RR.HUD.showHud(true);
      this.state = 'playing';
      RR.Targets.startWave(1);
      RR.HUD.showBanner('WAVE 1 — CLEAR THE YARD');
      RR.Audio.horn();
      this.renderer.domElement.requestPointerLock();
    },

    pauseGame: function () {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      RR.HUD.showOverlay('overlay-pause');
    },

    resumeGame: function () {
      if (this.state !== 'paused') return;
      RR.Audio.unlock();
      this.state = 'playing';
      RR.HUD.showOverlay(null);
      this.renderer.domElement.requestPointerLock();
    },

    endGame: function (won) {
      this.state = 'over';
      this.won = won;
      if (document.pointerLockElement) document.exitPointerLock();
      RR.HUD.showHud(false);
      var acc = RR.Player.shots > 0 ? Math.round(100 * RR.Player.hits / RR.Player.shots) : 0;
      var m = Math.floor(this.elapsed / 60), s = Math.floor(this.elapsed % 60);
      RR.HUD.showEnd(won, {
        score: this.score,
        waves: won ? 5 : this.wave - 1,
        accuracy: acc,
        time: m + ':' + (s < 10 ? '0' : '') + s,
        shots: RR.Player.shots
      });
      if (won) RR.Audio.win(); else RR.Audio.lose();
    },

    nextWave: function () {
      this.wave++;
      if (this.wave > 5) { this.endGame(true); return; }
      RR.HUD.setWave(this.wave);
      RR.HUD.showBanner('WAVE ' + this.wave + ' — THEY KEEP COMING');
      RR.Audio.horn();
      RR.Targets.startWave(this.wave);
    },

    loop: function () {
      var self = this;
      requestAnimationFrame(function () { self.loop(); });
      var dt = Math.min(this.clock.getDelta(), 0.05);

      if (this.state === 'playing') {
        this.elapsed += dt;
        RR.HUD.setTimer(this.elapsed);
        RR.Player.update(dt);
        RR.Targets.update(dt, RR.Player.pos, function (dmg) { RR.Player.damage(dmg); });
        if (RR.Targets.aliveCount() <= 0) {
          this.intermission += dt;
          if (this.intermission === dt || this.intermission < 0.01) RR.HUD.showBanner('WAVE CLEAR!', 1600);
          if (this.intermission > 2.5) { this.intermission = 0; this.nextWave(); }
        }
      } else if (this.state === 'title') {
        // Slow cinematic pan behind the start overlay.
        var t = performance.now() * 0.0001;
        this.camera.position.set(Math.sin(t) * 18, 6, 26 + Math.cos(t) * 6);
        this.camera.lookAt(0, 1.5, -10);
        RR.Targets.update(dt, { x: 0, z: 26 }, function () {});
      }
      // 'paused' and 'over' freeze the world; the end screen sits on the last frame.

      this.renderer.render(this.scene, this.camera);
    }
  };

  window.addEventListener('load', function () { RR.Game.init(); });
})();
