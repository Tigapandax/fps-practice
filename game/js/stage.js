// Range Rush — deterministic staging for screenshots (?shot=title|play|play2|end).
// Pointer Lock cannot work in a headless screenshot, so staging forces a fixed
// scene state and a fixed camera instead of real input.
(function () {
  window.RR = window.RR || {};

  function params() {
    var q = {};
    window.location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0]) q[p[0]] = decodeURIComponent(p[1] || '');
    });
    return q;
  }

  RR.Stage = {
    mode: null,

    apply: function () {
      var mode = params().shot;
      if (!mode) return;
      this.mode = mode;
      var G = RR.Game;

      if (mode === 'title') {
        // Start screen over a live yard: boards popping, camera mid-pan.
        G.state = 'title';
        RR.HUD.showOverlay('overlay-start');
        RR.HUD.showHud(false);
        return;
      }

      // All gameplay shots share a playing state with a scripted scene.
      G.state = 'playing';
      RR.HUD.showOverlay(null);
      RR.HUD.showHud(true);
      RR.Targets.clearAll();

      if (mode === 'play') {
        G.score = 350; G.wave = 2; G.elapsed = 47;
        RR.Player.reset();
        RR.Player.health = 80; RR.Player.ammo = 8;
        RR.Player.pos.set(0, 0, 20); RR.Player.yaw = 0.12; RR.Player.pitch = -0.02;
        this.raiseBoards([0, 1, 2, 5]);
        this.spawnRusherAt(-8, -6, 1);
        this.spawnRusherAt(12, -14, 2);
        RR.HUD.setScore(350); RR.HUD.setWave(2); RR.HUD.setTimer(47);
        RR.HUD.setHealth(80); RR.HUD.setAmmo(8, false);
      } else if (mode === 'play2') {
        G.score = 720; G.wave = 3; G.elapsed = 96;
        RR.Player.reset();
        RR.Player.health = 55; RR.Player.ammo = 5;
        RR.Player.pos.set(-10, 0, 12); RR.Player.yaw = -0.55; RR.Player.pitch = 0.0;
        this.raiseBoards([3, 4, 7]);
        this.spawnRusherAt(-4, 2, 1);   // drone right in front of the player
        this.spawnRusherAt(18, -2, 2);
        RR.HUD.setScore(720); RR.HUD.setWave(3); RR.HUD.setTimer(96);
        RR.HUD.setHealth(55); RR.HUD.setAmmo(5, false);
        RR.HUD.flashDamage();
      } else if (mode === 'end') {
        G.state = 'over';
        G.won = true;
        G.score = 1420; G.elapsed = 161;
        RR.Player.reset();
        RR.Player.health = 62; RR.Player.shots = 74; RR.Player.hits = 50;
        RR.Player.pos.set(0, 0, 20); RR.Player.yaw = 0; RR.Player.pitch = 0;
        this.raiseBoards([1, 2, 8]);
        RR.HUD.showHud(false);
        RR.HUD.showEnd(true, { score: 1420, waves: 5, accuracy: 68, time: '2:41', shots: 74 });
      }
    },

    raiseBoards: function (indices) {
      var self = this;
      indices.forEach(function (i, n) {
        var t = RR.Targets.list[i];
        if (!t) return;
        t.state = 'up'; t.group.visible = true; t.timer = 999;
      });
      RR.Targets.rebuildShootables();
    },

    spawnRusherAt: function (x, z, hp) {
      // Reuse the rusher factory through a staged spawn: place one manually.
      var g = (function () {
        // Minimal inline build mirroring targets.js makeRusher (staging only).
        var grp = new THREE.Group();
        var body = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.65, 0),
          new THREE.MeshLambertMaterial({ color: 0x8a2be2, flatShading: true })
        );
        body.position.y = 1.5;
        grp.add(body);
        var eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xff2e4d })
        );
        eye.position.set(0, 1.55, 0.55);
        grp.add(eye);
        var fin = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.1, 0.3),
          new THREE.MeshLambertMaterial({ color: 0x3a2a55 })
        );
        fin.position.y = 2.1;
        grp.add(fin);
        grp.userData.kind = 'rusher';
        grp.userData.hp = hp || 2;
        body.userData.ref = grp; eye.userData.ref = grp; fin.userData.ref = grp;
        return grp;
      })();
      g.position.set(x, 0, z);
      RR.Targets.scene.add(g);
      RR.Targets.rushers.push({ group: g, speed: 0, flash: 0 }); // speed 0: frozen pose
      RR.Targets.rebuildShootables();
    }
  };

  // Run staging right after the game boots (main.js inits on window load).
  window.addEventListener('load', function () {
    setTimeout(function () { RR.Stage.apply(); }, 50);
  });
})();
