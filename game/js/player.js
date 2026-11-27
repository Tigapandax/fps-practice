// Range Rush — the player: pointer-lock look, WASD movement, shooting, reload.
(function () {
  window.RR = window.RR || {};

  RR.Player = {
    pos: null,          // THREE.Vector3, feet position (eye = pos.y + 1.7)
    yaw: 0, pitch: 0,
    vy: 0, grounded: true,
    health: 100,
    ammo: 12, magSize: 12, reloading: false, reloadT: 0,
    shots: 0, hits: 0,
    keys: {},
    locked: false,
    colliders: [],
    radius: 0.5,

    init: function (camera, colliders) {
      this.camera = camera;
      this.colliders = colliders;
      this.pos = new THREE.Vector3(0, 0, 26);
      this.yaw = 0; this.pitch = 0;
      this.buildGun();
    },

    buildGun: function () {
      // A simple blocky rifle viewmodel, attached to the camera.
      var g = new THREE.Group();
      var dark = new THREE.MeshLambertMaterial({ color: 0x22262e });
      var mid = new THREE.MeshLambertMaterial({ color: 0x4a515e });
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.62), dark);
      g.add(body);
      var barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), mid);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.03, -0.45);
      g.add(barrel);
      var grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.1), dark);
      grip.position.set(0, -0.15, 0.18);
      grip.rotation.x = 0.3;
      g.add(grip);
      var mag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.12), mid);
      mag.position.set(0, -0.16, -0.05);
      mag.rotation.x = 0.15;
      g.add(mag);
      // Muzzle flash: a bright plane that blinks on for one frame per shot.
      this.flash = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.4),
        new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0, side: THREE.DoubleSide })
      );
      this.flash.position.set(0, 0.03, -0.65);
      g.add(this.flash);
      g.position.set(0.32, -0.32, -0.6);
      g.scale.setScalar(0.72); // keep the viewmodel compact in frame
      this.gun = g;
      this.gunKick = 0;
      this.camera.add(g);
    },

    bind: function (dom, callbacks) {
      var self = this;
      this.cb = callbacks;
      dom.addEventListener('click', function () {
        if (self.locked || RR.Game.state !== 'playing') return;
        dom.requestPointerLock();
      });
      document.addEventListener('pointerlockchange', function () {
        self.locked = (document.pointerLockElement === dom);
        if (!self.locked && RR.Game.state === 'playing') self.cb.onPause();
      });
      document.addEventListener('mousemove', function (e) {
        if (!self.locked || RR.Game.state !== 'playing') return;
        self.yaw -= e.movementX * 0.0021;
        self.pitch -= e.movementY * 0.0021;
        self.pitch = Math.max(-1.45, Math.min(1.45, self.pitch));
      });
      document.addEventListener('mousedown', function (e) {
        if (!self.locked || RR.Game.state !== 'playing' || e.button !== 0) return;
        self.shoot();
      });
      document.addEventListener('keydown', function (e) {
        self.keys[e.code] = true;
        if (e.code === 'KeyR') self.startReload();
        if (e.code === 'Space') e.preventDefault();
      });
      document.addEventListener('keyup', function (e) { self.keys[e.code] = false; });
    },

    shoot: function () {
      if (this.reloading) return;
      if (this.ammo <= 0) { RR.Audio.empty(); this.startReload(); return; }
      this.ammo--;
      this.shots++;
      this.gunKick = 1;
      this.flash.material.opacity = 0.95;
      RR.Audio.shot();
      var dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      var rc = new THREE.Raycaster(this.camera.getWorldPosition(new THREE.Vector3()), dir);
      rc.far = 120;
      var hits = rc.intersectObjects(RR.Targets.shootables, false);
      if (hits.length > 0) {
        var kind = RR.Targets.registerHit(hits[0].object, this.cb.onScore);
        if (kind) { this.hits++; RR.Audio.hit(); this.cb.onHitmarker(); }
      }
      this.cb.onAmmo();
    },

    startReload: function () {
      if (this.reloading || this.ammo === this.magSize) return;
      this.reloading = true;
      this.reloadT = 1.2;
      RR.Audio.reload();
      this.cb.onReload(true);
    },

    damage: function (amount) {
      if (RR.Game.state !== 'playing') return;
      this.health = Math.max(0, this.health - amount);
      RR.Audio.hurt();
      this.cb.onDamage();
      if (this.health <= 0) this.cb.onDeath();
    },

    reset: function () {
      this.pos.set(0, 0, 26);
      this.yaw = 0; this.pitch = 0;
      this.health = 100; this.ammo = this.magSize;
      this.reloading = false; this.shots = 0; this.hits = 0;
      this.keys = {};
    },

    update: function (dt) {
      // Reload timer.
      if (this.reloading) {
        this.reloadT -= dt;
        if (this.reloadT <= 0) {
          this.reloading = false;
          this.ammo = this.magSize;
          this.cb.onReload(false);
          this.cb.onAmmo();
        }
      }
      // Muzzle flash + gun kick decay.
      this.flash.material.opacity = Math.max(0, this.flash.material.opacity - dt * 12);
      this.gunKick = Math.max(0, this.gunKick - dt * 6);
      this.gun.position.z = -0.55 + this.gunKick * 0.06;
      this.gun.position.y = -0.3 + this.gunKick * 0.02;

      // Movement: WASD relative to yaw, axis-separated so walls slide, not stick.
      var speed = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 7.5 : 5.0;
      var fwd = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0);
      var strafe = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0);
      var sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      var mx = (-sin * fwd + cos * strafe) * speed * dt;
      var mz = (-cos * fwd - sin * strafe) * speed * dt;
      this.tryMove(mx, 0);
      this.tryMove(0, mz);

      // Jump + gravity.
      if (this.keys['Space'] && this.grounded) { this.vy = 6.5; this.grounded = false; }
      this.vy -= 18 * dt;
      this.pos.y += this.vy * dt;
      if (this.pos.y <= 0) { this.pos.y = 0; this.vy = 0; this.grounded = true; }

      // Head bob while moving on the ground.
      var moving = (fwd !== 0 || strafe !== 0) && this.grounded;
      this.bobT = (this.bobT || 0) + dt * (moving ? 9 : 0);
      var bob = moving ? Math.sin(this.bobT) * 0.05 : 0;

      this.camera.position.set(this.pos.x, this.pos.y + 1.7 + bob, this.pos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
    },

    tryMove: function (dx, dz) {
      var nx = this.pos.x + dx, nz = this.pos.z + dz;
      var r = this.radius;
      for (var i = 0; i < this.colliders.length; i++) {
        var c = this.colliders[i];
        if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) return;
      }
      this.pos.x = nx; this.pos.z = nz;
    }
  };
})();
