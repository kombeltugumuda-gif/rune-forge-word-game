// RUNE FORGE — input: keyboard typing and mouse clicks on tiles and buttons.
// One job: turn raw events into world calls; hit-testing lives in render.js
// (the same layout numbers draw the tiles and test the clicks).
export function attachInput(canvas, world, layout, onAction) {
  function keyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (world.screen === 'title') {
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        world.startGame();
        onAction();
      }
      return;
    }
    if (world.screen === 'over' || world.screen === 'win') {
      if (key === 'Enter' || key === 'r' || key === 'R') {
        event.preventDefault();
        world.startGame();
        onAction();
      }
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      world.forge();
      onAction();
    } else if (key === 'Backspace') {
      event.preventDefault();
      world.unuseTile();
      onAction();
    } else if (key === 'Escape') {
      world.clearWord();
      onAction();
    } else if (key === 'r' || key === 'R') {
      world.redraw();
      onAction();
    } else if (/^[a-zA-Z]$/.test(key)) {
      const letter = key.toUpperCase();
      const index = world.rack.findIndex((tile) => tile.letter === letter);
      if (index !== -1) {
        world.useTile(index);
        onAction();
      }
    }
  }

  function click(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 800;
    if (world.screen === 'title') {
      if (layout.startButton && inside(x, y, layout.startButton)) {
        world.startGame();
        onAction();
      }
      return;
    }
    if (world.screen === 'over' || world.screen === 'win') {
      if (layout.againButton && inside(x, y, layout.againButton)) {
        world.startGame();
        onAction();
      }
      return;
    }
    const tileIndex = layout.rackTiles.findIndex((box) => inside(x, y, box));
    if (tileIndex !== -1) {
      world.useTile(tileIndex);
      onAction();
      return;
    }
    const wordIndex = layout.wordTiles.findIndex((box) => inside(x, y, box));
    if (wordIndex !== -1) {
      // Clicking a forged letter puts that tile (and everything after it) back.
      while (world.word.length > wordIndex) world.unuseTile();
      onAction();
      return;
    }
    if (layout.forgeButton && inside(x, y, layout.forgeButton)) {
      world.forge();
      onAction();
      return;
    }
    if (layout.redrawButton && inside(x, y, layout.redrawButton)) {
      world.redraw();
      onAction();
    }
  }

  window.addEventListener('keydown', keyDown);
  canvas.addEventListener('click', click);
  return () => {
    window.removeEventListener('keydown', keyDown);
    canvas.removeEventListener('click', click);
  };
}

function inside(x, y, box) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}
