// "Cable" entre la pantalla y el mundo. Hoy: el mundo corre dentro de esta pagina (modo local, sin conexion).
// Manana: ArcNet.online(url, perfil) hablara con un servidor por WebSocket y devolvera EXACTAMENTE la misma interfaz,
// asi que el resto del cliente (dibujo, controles, menus) no cambia.
(function () {
  "use strict";
  const ArcNet = {
    // opts: { mode: "coop" | "dm" | "team", team: 0|1 (solo clanes), seed }
    local(profile, opts) {
      opts = opts || {};
      const world = new ArcSim.World(opts.seed || 1337, { mode: opts.mode || "coop" });
      const me = world.addPlayer(profile, { team: opts.mode === "team" ? (opts.team || 0) : null });
      world.populate(me);
      let listener = null, last = performance.now(), acc = 0, paused = false;
      const timer = setInterval(() => {
        const now = performance.now(); acc += Math.min(0.25, (now - last) / 1000); last = now; if (paused) acc = 0;
        while (acc >= ArcSim.TICK) { world.step(ArcSim.TICK); acc -= ArcSim.TICK; }
        const snap = world.snapshot(me.id);
        if (snap && listener) listener(JSON.parse(JSON.stringify(snap)));   // pasa por JSON, como pasaria por internet
      }, 33);
      return {
        mode: opts.mode || "coop", id: me.id, seed: world.seed,
        send: cmd => world.command(me.id, cmd),
        onSnapshot: fn => { listener = fn; },
        exportProfile: () => world.exportProfile(me.id),
        stop: () => clearInterval(timer), pause: v => { paused = !!v; },
        _world: world
      };
    }
    // online(url, profile, opts) { ... }   // pendiente: WebSocket + el mismo contrato (send / onSnapshot / exportProfile)
  };
  window.ArcNet = ArcNet;
})();
