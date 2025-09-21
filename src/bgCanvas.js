export function startCheckerBackground({
  color1 = "#FFF5EE",   // u_color1
  color2 = "#FFC0CB",   // u_color2
  tile   = 80,          // ~ 1 / u_size (px)
  speedX = 40,          // like u_speed.x (px/s)
  speedY = -40,         // like u_speed.y (px/s)
} = {}) {
  const c = document.getElementById("bg");
  const ctx = c.getContext("2d");

  function resize() {
    c.width = innerWidth;
    c.height = innerHeight;
  }
  addEventListener("resize", resize);
  resize();

  let offX = 0, offY = 0;
  let last = performance.now();

  function loop(t) {
    const dt = (t - last) / 1000;
    last = t;

    offX = (offX + speedX * dt) % (tile * 2);
    offY = (offY + speedY * dt) % (tile * 2);

    ctx.clearRect(0, 0, c.width, c.height);

    for (let y = -tile * 2; y < c.height + tile * 2; y += tile) {
      for (let x = -tile * 2; x < c.width + tile * 2; x += tile) {
        const ix = Math.floor((x + offX) / tile);
        const iy = Math.floor((y + offY) / tile);
        ctx.fillStyle = ((ix + iy) % 2 === 0) ? color1 : color2;
        ctx.fillRect(x + offX, y + offY, tile, tile);
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}