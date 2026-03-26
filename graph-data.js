/**
 * graph-data.js — Predefined map presets for the bidirectional search visualizer.
 * Each preset returns { nodes: [{id, label, x, y}], edges: [{from, to, weight}] }
 */

const GraphData = (() => {

  /* ── City Grid (6×5) ── */
  function cityGrid() {
    const cols = 7, rows = 5;
    const nodes = [];
    const edges = [];
    const labels = [
      'Main St', 'Park Ave', 'Oak Blvd', 'Elm Rd', 'River Dr',
      'Hill Ln', 'Maple Ct', 'Pine Way', 'Cedar St', 'Lake Ave',
      'Birch Rd', 'Ash Blvd', 'Bay Dr', 'Fox Ln', 'Ivy Ct',
      'Dawn Rd', 'Sun Ave', 'Moon St', 'Star Blvd', 'Cloud Dr',
      'Rain Ln', 'Snow Ct', 'Wind Way', 'Storm Rd', 'Haze Ave',
      'Mist St', 'Dew Blvd', 'Frost Dr', 'Brook Ln', 'Glen Ct',
      'Vale Way', 'Crest Rd', 'Ridge Ave', 'Cliff Blvd', 'Shore Dr'
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        nodes.push({
          id,
          label: labels[id] || `Node ${id}`,
          x: 0.12 + (c / (cols - 1)) * 0.76,
          y: 0.12 + (r / (rows - 1)) * 0.76
        });
        // horizontal edge
        if (c > 0) {
          const w = 1 + Math.floor(Math.random() * 3);
          edges.push({ from: id - 1, to: id, weight: w });
        }
        // vertical edge
        if (r > 0) {
          const w = 1 + Math.floor(Math.random() * 3);
          edges.push({ from: id - cols, to: id, weight: w });
        }
        // occasional diagonal
        if (r > 0 && c > 0 && Math.random() > 0.65) {
          edges.push({ from: (r - 1) * cols + (c - 1), to: id, weight: 2 });
        }
      }
    }
    return { nodes, edges };
  }

  /* ── Metro Network ── */
  function metroNetwork() {
    const raw = [
      { id: 0,  label: 'Central Station',  x: 0.50, y: 0.48 },
      { id: 1,  label: 'North Gate',       x: 0.50, y: 0.12 },
      { id: 2,  label: 'South Plaza',      x: 0.50, y: 0.85 },
      { id: 3,  label: 'East Terminal',     x: 0.85, y: 0.48 },
      { id: 4,  label: 'West Hub',          x: 0.15, y: 0.48 },
      { id: 5,  label: 'NE Junction',      x: 0.73, y: 0.20 },
      { id: 6,  label: 'NW Park',          x: 0.27, y: 0.20 },
      { id: 7,  label: 'SE Market',        x: 0.73, y: 0.75 },
      { id: 8,  label: 'SW Garden',        x: 0.27, y: 0.75 },
      { id: 9,  label: 'Airport',          x: 0.90, y: 0.15 },
      { id: 10, label: 'University',       x: 0.12, y: 0.15 },
      { id: 11, label: 'Harbor',           x: 0.88, y: 0.82 },
      { id: 12, label: 'Stadium',          x: 0.12, y: 0.82 },
      { id: 13, label: 'Tech Park',        x: 0.65, y: 0.35 },
      { id: 14, label: 'Old Town',         x: 0.35, y: 0.35 },
      { id: 15, label: 'Riverside',        x: 0.65, y: 0.62 },
      { id: 16, label: 'Hillside',         x: 0.35, y: 0.62 },
      { id: 17, label: 'Museum',           x: 0.50, y: 0.30 },
    ];

    const edgePairs = [
      [0,1],[0,2],[0,3],[0,4],[0,13],[0,14],[0,15],[0,16],[0,17],
      [1,5],[1,6],[1,17],
      [2,7],[2,8],
      [3,5],[3,7],[3,13],
      [4,6],[4,8],[4,14],
      [5,9],[5,13],
      [6,10],[6,14],
      [7,11],[7,15],
      [8,12],[8,16],
      [9,11],
      [10,12],
      [13,17],[14,17],
      [13,15],[14,16],
      [15,16],
    ];

    const edges = edgePairs.map(([a, b]) => ({
      from: a, to: b,
      weight: Math.round(Math.hypot(raw[a].x - raw[b].x, raw[a].y - raw[b].y) * 10)
    }));

    return { nodes: raw, edges };
  }

  /* ── Random Graph ── */
  function randomGraph() {
    const count = 25;
    const nodes = [];
    // Place nodes with some spacing
    for (let i = 0; i < count; i++) {
      let x, y, ok;
      let attempts = 0;
      do {
        x = 0.08 + Math.random() * 0.84;
        y = 0.08 + Math.random() * 0.84;
        ok = true;
        for (const n of nodes) {
          if (Math.hypot(n.x - x, n.y - y) < 0.1) { ok = false; break; }
        }
        attempts++;
      } while (!ok && attempts < 100);
      nodes.push({ id: i, label: `N${i}`, x, y });
    }

    // Connect nodes within proximity
    const edges = [];
    const edgeSet = new Set();
    for (let i = 0; i < count; i++) {
      const dists = nodes
        .map((n, j) => ({ j, d: Math.hypot(nodes[i].x - n.x, nodes[i].y - n.y) }))
        .filter(e => e.j !== i)
        .sort((a, b) => a.d - b.d);

      // Connect to 2–4 nearest
      const connectCount = 2 + Math.floor(Math.random() * 3);
      for (let k = 0; k < Math.min(connectCount, dists.length); k++) {
        const j = dists[k].j;
        const key = Math.min(i, j) + '-' + Math.max(i, j);
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({ from: i, to: j, weight: Math.round(dists[k].d * 10) });
        }
      }
    }
    return { nodes, edges };
  }

  /* ── Maze-like ── */
  function mazeLike() {
    // Generate a grid with some walls removed to form a maze-like structure
    const cols = 8, rows = 6;
    const nodes = [];
    const edges = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        nodes.push({
          id,
          label: `${String.fromCharCode(65 + r)}${c + 1}`,
          x: 0.08 + (c / (cols - 1)) * 0.84,
          y: 0.08 + (r / (rows - 1)) * 0.84
        });
      }
    }

    // Create a spanning tree (maze) using randomized DFS
    const visited = new Set();
    const stack = [0];
    visited.add(0);
    const edgeSet = new Set();

    function addEdge(a, b) {
      const key = Math.min(a, b) + '-' + Math.max(a, b);
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push({ from: a, to: b, weight: 1 });
      }
    }

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const r = Math.floor(current / cols);
      const c = current % cols;
      const neighbors = [];
      if (r > 0) neighbors.push(current - cols);
      if (r < rows - 1) neighbors.push(current + cols);
      if (c > 0) neighbors.push(current - 1);
      if (c < cols - 1) neighbors.push(current + 1);

      const unvisited = neighbors.filter(n => !visited.has(n));
      if (unvisited.length > 0) {
        const next = unvisited[Math.floor(Math.random() * unvisited.length)];
        addEdge(current, next);
        visited.add(next);
        stack.push(next);
      } else {
        stack.pop();
      }
    }

    // Add some extra edges to make it not a pure tree (30% of possible edges)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        if (c < cols - 1 && Math.random() > 0.6) addEdge(id, id + 1);
        if (r < rows - 1 && Math.random() > 0.6) addEdge(id, id + cols);
      }
    }

    return { nodes, edges };
  }

  return { cityGrid, metroNetwork, randomGraph, mazeLike };
})();
