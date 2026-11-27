// Range Rush — the yard: ground, walls, crates, barrels, stands, sky.
// Layout is fixed (hand-placed), so every run and every screenshot looks the same.
(function () {
  window.RR = window.RR || {};

  // Solid boxes the player and the rushers must walk around: {minX, maxX, minZ, maxZ}
  function boxCollider(x, z, w, d) {
    return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
  }

  RR.World = {
    SIZE: 70,            // arena is SIZE x SIZE metres, centred on 0,0
    STANDS: [           // pop-up target stands: [x, z, facingYaw]
      [-14, -18, 0.5], [0, -22, 0], [14, -18, -0.5],
      [-24, -6, 1.2], [24, -6, -1.2], [-20, 8, 0.9],
      [20, 8, -0.9], [-10, 16, 0.3], [10, 16, -0.3], [0, 24, 0]
    ],
    RUSHER_SPAWNS: [    // arena-edge gates where rusher drones enter
      [-30, -30], [30, -30], [-30, 30], [30, 30], [0, -32], [-32, 0], [32, 0], [0, 32]
    ],

    build: function (scene) {
      var colliders = [];
      var S = this.SIZE, H = S / 2;

      scene.background = new THREE.Color(0x0e1a2c);
      scene.fog = new THREE.Fog(0x0e1a2c, 45, 130);

      var hemi = new THREE.HemisphereLight(0xbfd9ff, 0x3a2f22, 0.85);
      scene.add(hemi);
      var sun = new THREE.DirectionalLight(0xffe6b0, 1.1);
      sun.position.set(25, 40, 15);
      scene.add(sun);

      // Ground: dark asphalt with a painted yard grid.
      var ground = new THREE.Mesh(
        new THREE.PlaneGeometry(S + 30, S + 30),
        new THREE.MeshLambertMaterial({ color: 0x2b2f36 })
      );
      ground.rotation.x = -Math.PI / 2;
      scene.add(ground);
      var grid = new THREE.GridHelper(S, 14, 0x4a5a70, 0x39465a);
      grid.position.y = 0.02;
      scene.add(grid);

      // Centre firing line — a warm strip the player starts behind.
      var line = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 1.2),
        new THREE.MeshBasicMaterial({ color: 0xffd75e })
      );
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.03, 26);
      scene.add(line);

      // Perimeter walls.
      var wallMat = new THREE.MeshLambertMaterial({ color: 0x5a4a3a });
      var wallTop = new THREE.MeshLambertMaterial({ color: 0xffd75e });
      [[0, -H - 1, S + 4, 2], [0, H + 1, S + 4, 2], [-H - 1, 0, 2, S + 4], [H + 1, 0, 2, S + 4]]
        .forEach(function (w) {
          var wall = new THREE.Mesh(new THREE.BoxGeometry(w[2], 3.4, w[3]), wallMat);
          wall.position.set(w[0], 1.7, w[1]);
          scene.add(wall);
          var cap = new THREE.Mesh(new THREE.BoxGeometry(w[2], 0.25, w[3]), wallTop);
          cap.position.set(w[0], 3.5, w[1]);
          scene.add(cap);
          colliders.push(boxCollider(w[0], w[1], w[2], w[3]));
        });

      // Crates (cover) — hand-placed pairs and singles.
      var crateMat = new THREE.MeshLambertMaterial({ color: 0x8a6b3f });
      var crateDark = new THREE.MeshLambertMaterial({ color: 0x6b5230 });
      var crates = [
        [-12, -8, 2, 2, 0], [12, -8, 2, 2, 0], [-6, -16, 3, 2, 0.4], [8, -16, 2, 2, 0],
        [-18, 2, 2, 3, 0], [18, 2, 3, 2, 0.3], [-8, 10, 2, 2, 0], [8, 10, 2, 2, 0],
        [0, -4, 4, 1.6, 0], [-22, -16, 2, 2, 0.7], [22, -16, 2, 2, -0.5], [-4, 22, 3, 2, 0]
      ];
      crates.forEach(function (c, i) {
        var h = 1.6 + (i % 3) * 0.5;
        var m = new THREE.Mesh(new THREE.BoxGeometry(c[2], h, c[3]), i % 2 ? crateDark : crateMat);
        m.position.set(c[0], h / 2, c[1]);
        m.rotation.y = c[4];
        scene.add(m);
        // Collision uses the unrotated footprint (rotation is small, footprint still safe).
        colliders.push(boxCollider(c[0], c[1], c[2] + 0.2, c[3] + 0.2));
      });

      // Barrels — bright, round, easy to read at a distance.
      var barrelMat = new THREE.MeshLambertMaterial({ color: 0xc23b2e });
      var barrelMat2 = new THREE.MeshLambertMaterial({ color: 0x2e7dc2 });
      [[-16, -12], [16, -12], [-26, 12], [26, 12], [4, 18], [-4, -26]].forEach(function (p, i) {
        var b = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.5, 14), i % 2 ? barrelMat2 : barrelMat);
        b.position.set(p[0], 0.75, p[1]);
        scene.add(b);
        colliders.push(boxCollider(p[0], p[1], 1.5, 1.5));
      });

      // Target stands — low wooden frames the pop-up boards rise from.
      var standMat = new THREE.MeshLambertMaterial({ color: 0x4c3a26 });
      this.STANDS.forEach(function (s) {
        var base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.9), standMat);
        base.position.set(s[0], 0.12, s[1]);
        base.rotation.y = s[2];
        scene.add(base);
        var post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), standMat);
        post.position.set(s[0], 0.5, s[1]);
        scene.add(post);
      });

      // Neon corner pylons — the yard's signature look.
      var pylonMat = new THREE.MeshBasicMaterial({ color: 0x39d0ff });
      [[-H, -H], [H, -H], [-H, H], [H, H]].forEach(function (p) {
        var py = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), pylonMat);
        py.position.set(p[0], 3.5, p[1]);
        scene.add(py);
      });

      return { colliders: colliders };
    }
  };
})();
