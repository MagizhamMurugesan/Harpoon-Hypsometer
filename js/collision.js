export class CollisionSystem {
  static aabb(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  static circle(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const radiusSum = a.radius + b.radius;
    return dx * dx + dy * dy <= radiusSum * radiusSum;
  }

  static pointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.width &&
      py >= rect.y &&
      py <= rect.y + rect.height
    );
  }

  /**
   * Resolve collisions for the current frame.
   * Expand with harpoon/target/hazard checks as entities are added.
   */
  update(state) {
    // Placeholder for entity-vs-entity and entity-vs-bounds checks
    if (state.player.x < 0) {
      state.player.x = 0;
    } else if (state.player.x + state.player.width > state.canvasWidth) {
      state.player.x = state.canvasWidth - state.player.width;
    }
  }
}
