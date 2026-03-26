/**
 * search.js — Bidirectional BFS and standard BFS implementations.
 * Returns step-by-step snapshots for animation.
 */

const SearchAlgorithms = (() => {

  /**
   * Build an adjacency list from edges (undirected).
   */
  function buildAdjList(nodes, edges) {
    const adj = {};
    for (const n of nodes) adj[n.id] = [];
    for (const e of edges) {
      adj[e.from].push({ to: e.to, weight: e.weight });
      adj[e.to].push({ to: e.from, weight: e.weight });
    }
    return adj;
  }

  /**
   * Bidirectional BFS — returns array of step snapshots.
   * Each snapshot: {
   *   forwardFrontier, backwardFrontier,
   *   forwardVisited, backwardVisited,
   *   forwardParent, backwardParent,
   *   meetingNode (null until found),
   *   path (null until found),
   *   done
   * }
   */
  function bidirectionalBFS(nodes, edges, startId, goalId) {
    const adj = buildAdjList(nodes, edges);
    const steps = [];

    if (startId === goalId) {
      steps.push({
        forwardFrontier: [startId],
        backwardFrontier: [goalId],
        forwardVisited: new Set([startId]),
        backwardVisited: new Set([goalId]),
        forwardParent: {},
        backwardParent: {},
        meetingNode: startId,
        path: [startId],
        done: true
      });
      return steps;
    }

    let fQueue = [startId];
    let bQueue = [goalId];
    const fVisited = new Set([startId]);
    const bVisited = new Set([goalId]);
    const fParent = {}; fParent[startId] = null;
    const bParent = {}; bParent[goalId] = null;
    let meetingNode = null;

    // Record initial state
    steps.push(snapshot(fQueue, bQueue, fVisited, bVisited, fParent, bParent, null, null, false));

    while (fQueue.length > 0 || bQueue.length > 0) {
      // Expand forward
      if (fQueue.length > 0) {
        const nextF = [];
        for (const node of fQueue) {
          for (const neighbor of adj[node]) {
            if (!fVisited.has(neighbor.to)) {
              fVisited.add(neighbor.to);
              fParent[neighbor.to] = node;
              nextF.push(neighbor.to);

              if (bVisited.has(neighbor.to)) {
                meetingNode = neighbor.to;
                break;
              }
            }
          }
          if (meetingNode !== null) break;
        }
        fQueue = nextF;
        if (meetingNode !== null) {
          const path = reconstructPath(fParent, bParent, meetingNode);
          steps.push(snapshot(fQueue, bQueue, fVisited, bVisited, fParent, bParent, meetingNode, path, true));
          return steps;
        }
        steps.push(snapshot([...fQueue], [...bQueue], new Set(fVisited), new Set(bVisited),
          { ...fParent }, { ...bParent }, null, null, false));
      }

      // Expand backward
      if (bQueue.length > 0) {
        const nextB = [];
        for (const node of bQueue) {
          for (const neighbor of adj[node]) {
            if (!bVisited.has(neighbor.to)) {
              bVisited.add(neighbor.to);
              bParent[neighbor.to] = node;
              nextB.push(neighbor.to);

              if (fVisited.has(neighbor.to)) {
                meetingNode = neighbor.to;
                break;
              }
            }
          }
          if (meetingNode !== null) break;
        }
        bQueue = nextB;
        if (meetingNode !== null) {
          const path = reconstructPath(fParent, bParent, meetingNode);
          steps.push(snapshot(fQueue, bQueue, fVisited, bVisited, fParent, bParent, meetingNode, path, true));
          return steps;
        }
        steps.push(snapshot([...bQueue], [...fQueue], new Set(fVisited), new Set(bVisited),
          { ...fParent }, { ...bParent }, null, null, false));

        // Re-record with correct order (swap was for snapshot, redo properly)
        steps[steps.length - 1] = snapshot([...fQueue], [...bQueue], new Set(fVisited), new Set(bVisited),
          { ...fParent }, { ...bParent }, null, null, false);
      }
    }

    // No path found
    steps.push(snapshot([], [], fVisited, bVisited, fParent, bParent, null, null, true));
    return steps;
  }

  function reconstructPath(fParent, bParent, meetingNode) {
    const path = [];
    // Forward path: start → meeting
    let node = meetingNode;
    while (node !== null && node !== undefined) {
      path.unshift(node);
      node = fParent[node];
    }
    // Backward path: meeting → goal
    node = bParent[meetingNode];
    while (node !== null && node !== undefined) {
      path.push(node);
      node = bParent[node];
    }
    return path;
  }

  function snapshot(fFrontier, bFrontier, fVisited, bVisited, fParent, bParent, meeting, path, done) {
    return {
      forwardFrontier: [...fFrontier],
      backwardFrontier: [...bFrontier],
      forwardVisited: new Set(fVisited),
      backwardVisited: new Set(bVisited),
      forwardParent: { ...fParent },
      backwardParent: { ...bParent },
      meetingNode: meeting,
      path: path ? [...path] : null,
      done
    };
  }

  /**
   * Standard BFS — for comparison. Returns total nodes explored count.
   */
  function standardBFS(nodes, edges, startId, goalId) {
    const adj = buildAdjList(nodes, edges);
    const visited = new Set([startId]);
    const parent = {}; parent[startId] = null;
    let queue = [startId];

    while (queue.length > 0) {
      const next = [];
      for (const node of queue) {
        if (node === goalId) {
          // reconstruct
          const path = [];
          let n = goalId;
          while (n !== null && n !== undefined) {
            path.unshift(n);
            n = parent[n];
          }
          return { explored: visited.size, path };
        }
        for (const neighbor of adj[node]) {
          if (!visited.has(neighbor.to)) {
            visited.add(neighbor.to);
            parent[neighbor.to] = node;
            next.push(neighbor.to);
          }
        }
      }
      queue = next;
    }

    return { explored: visited.size, path: null };
  }

  return { bidirectionalBFS, standardBFS };
})();
