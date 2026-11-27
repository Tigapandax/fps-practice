// Range Rush — pop-up targets and rusher drones.
// Targets: boards that rise from a stand, stay up a few seconds, then drop.
// Rushers: floating drones that beeline for the player and blow up on contact.
(function () {
  window.RR = window.RR || {};

  function makeTargetBoard() {
    var g = new THREE.Group();
    var face = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 28),
      new THREE.MeshLambertMaterial({ color: 0xf2ead8, side: THREE.DoubleSide })
    );
    face.position.y = 1.9;
    g.add(face);
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.85, 28),
      new THREE.MeshBasicMaterial({ color: 0xc23b2e, side: THREE.DoubleSide })
    );
    ring.position.set(0, 1.9, 0.01);
    g.add(ring);
    var bull = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 20),
      new THREE.MeshBasicMaterial({ color: 0xc23b2e, side: THREE.DoubleSide })
    );
    bull.position.set(0, 1.9, 0.02);
    g.add(bull);
    var pole = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.2, 0.16),
      new THREE.MeshLambertMaterial({ color: 0x4c3a26 })
    );
    pole.position.y = 0.6;
    g.add(pole);
    g.visible = false;
    g.userData.kind = 'target';
    face.userData.ref = g; ring.userData.ref = g; bull.userData.ref = g;
    return g;
  }

  function makeRusher() {
    var g = new THREE.Group();
    var body = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.65, 0),
      new THREE.MeshLambertMaterial({ color: 0x8a2be2, flatShading: true })
    );
    body.position.y = 1.5;
    g.add(body);
    var eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xff2e4d })
    );
    eye.position.set(0, 1.55, 0.55);
    g.add(eye);
    var fin = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.1, 0.3),
      new THREE.MeshLambertMaterial({ color: 0x3a2a55 })
    );
    fin.position.y = 2.1;
    g.add(fin);
    g.userData.kind = 'rusher';
    g.userData.hp = 2;
    body.userData.ref = g; eye.userData.ref = g; fin.userData.ref = g;
    return g;
  }

  RR.Targets = {
    list: [],       // {group, state:'up'|'down', timer, standIndex}
    rushers: [],    // {group, speed, flash}
    shootables: [], // meshes the raycaster tests
    spawned: 0,     // targets+rushers spawned this wave
    killed: 0,      // ...eliminated this wave

    init: function (scene, stands) {
      this.scene = scene;
      this.list = stands.map(function (s) {
        var g = makeTargetBoard();
        g.position.set(s[0], 0, s[1]);
        g.rotation.y = s[2]; // face the firing line (player side, +Z)
        scene.add(g);
        return { group: g, state: 'down', timer: 1 + Math.random() * 2, stand: s };
      });
      this.rebuildShootables();
    },

    rebuildShootables: function () {
      var out = [];
      this.list.forEach(function (t) {
        if (t.state === 'up') t.group.traverse(function (m) { if (m.isMesh) out.push(m); });
      });
      this.rushers.forEach(function (r) {
        r.group.traverse(function (m) { if (m.isMesh) out.push(m); });
      });
      this.shootables = out;
    },

    // Wave setup: choose which stands pop up and how many rushers arrive.
    startWave: function (wave) {
      this.spawned = 0; this.killed = 0; this.missed = 0;
      var self = this;
      this.list.forEach(function (t) { t.state = 'down'; t.group.visible = false; t.timer = 0.5 + Math.random() * 2; });
      this.popCount = Math.min(4 + wave, this.list.length);
      this.rusherCount = wave;          // wave 1: 1 rusher ... wave 5: 5 rushers
      this.rusherTimer = 3;
      this.popLeft = this.popCount;
      this.spawned = this.popCount + this.rusherCount;
      this.rebuildShootables();
    },

    update: function (dt, playerPos, onPlayerHit) {
      var self = this;
      // Pop-up cycle: a down board waits, rises, stays up, drops, waits again.
      this.list.forEach(function (t) {
        t.timer -= dt;
        if (t.state === 'down' && t.timer <= 0 && self.popLeft > 0) {
          t.state = 'up'; t.group.visible = true; t.timer = 4.5; self.popLeft--;
          RR.Audio.pop();
        } else if (t.state === 'up' && t.timer <= 0) {
          // Dropped un-shot: resolved as a miss, never re-queued.
          t.state = 'down'; t.group.visible = false; t.timer = 2 + Math.random() * 3;
          self.missed++;
        }
      });

      // Rusher arrivals, staggered through the wave.
      if (this.rusherCount > 0) {
        this.rusherTimer -= dt;
        if (this.rusherTimer <= 0) {
          this.rusherTimer = 4;
          this.rusherCount--;
          var sp = RR.World.RUSHER_SPAWNS[Math.floor(Math.random() * RR.World.RUSHER_SPAWNS.length)];
          var g = makeRusher();
          g.position.set(sp[0], 0, sp[1]);
          this.scene.add(g);
          this.rushers.push({ group: g, speed: 1.7 + Math.random() * 0.5, flash: 0 });
        }
      }

      // Rusher movement: hover-bob toward the player, explode on contact.
      var px = playerPos.x, pz = playerPos.z;
      for (var i = this.rushers.length - 1; i >= 0; i--) {
        var r = this.rushers[i];
        var dx = px - r.group.position.x, dz = pz - r.group.position.z;
        var d = Math.sqrt(dx * dx + dz * dz) || 1;
        r.group.position.x += (dx / d) * r.speed * dt;
        r.group.position.z += (dz / d) * r.speed * dt;
        r.group.position.y = Math.sin(performance.now() * 0.003 + i) * 0.15;
        r.group.rotation.y += dt * 2;
        if (r.flash > 0) {
          r.flash -= dt;
          r.group.children[0].material.color.setHex(0xffffff);
        } else {
          r.group.children[0].material.color.setHex(0x8a2be2);
        }
        if (d < 1.3) {
          // Contact: explode, hurt the player, remove the drone.
          this.scene.remove(r.group);
          this.rushers.splice(i, 1);
          this.killed++;
          RR.Audio.boom();
          onPlayerHit(12);
        }
      }
      this.rebuildShootables();
    },

    // Returns 'target' | 'rusher' | null. Applies damage/score via callback.
    registerHit: function (mesh, onScore) {
      var ref = mesh.userData.ref;
      if (!ref) return null;
      if (ref.userData.kind === 'target') {
        var t = null;
        for (var i = 0; i < this.list.length; i++) if (this.list[i].group === ref) { t = this.list[i]; break; }
        if (!t || t.state !== 'up') return null;
        t.state = 'down'; t.group.visible = false; t.timer = 3 + Math.random() * 3;
        this.killed++;
        onScore(100, 'TARGET +100');
        return 'target';
      }
      if (ref.userData.kind === 'rusher') {
        ref.userData.hp -= 1;
        var r = null;
        for (var j = 0; j < this.rushers.length; j++) if (this.rushers[j].group === ref) { r = this.rushers[j]; break; }
        if (r) r.flash = 0.12;
        if (ref.userData.hp <= 0) {
          this.scene.remove(ref);
          for (var k = 0; k < this.rushers.length; k++) if (this.rushers[k].group === ref) { this.rushers.splice(k, 1); break; }
          this.killed++;
          RR.Audio.boom();
          onScore(150, 'DRONE DOWN +150');
        } else {
          onScore(25, 'HIT +25');
        }
        return 'rusher';
      }
      return null;
    },

    // Entities left to resolve this wave: spawned minus shot, missed and exploded.
    aliveCount: function () { return (this.spawned - this.killed - (this.missed || 0)); },

    clearAll: function () {
      var self = this;
      this.list.forEach(function (t) { t.state = 'down'; t.group.visible = false; });
      this.rushers.forEach(function (r) { self.scene.remove(r.group); });
      this.rushers = [];
      this.rebuildShootables();
    }
  };
})();
