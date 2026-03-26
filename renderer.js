/**
 * renderer.js — Minimal Canvas rendering engine for the graph & search state.
 * Handles drawing nodes, edges, frontiers, visited sets, and paths with a flat design.
 */

const Renderer = (() => {
  let canvas, ctx;
  let currentNodes = [];
  let currentEdges = [];
  let nodeRadius = 16;
  let hoveredNode = null;
  let animationPhase = 0;

  // Colors mapping the CSS variables manually for canvas context (Dark Mode)
  const colors = {
    start: '#2eaadc',
    goal: '#e03e3e',
    forwardVisited: '#3b82f6',
    forwardFrontier: '#1e3a8a', /* Dark blue */
    backwardVisited: '#ef4444',
    backwardFrontier: '#450a0a', /* Dark red */
    path: '#10b981',
    meeting: '#f59e0b',
    nodeBase: '#252525',
    nodeStroke: '#404040',
    edgeBase: '#333333',
    textDark: '#ffffff',
    textLight: '#ffffff'
  };

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    animate();
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Update node radius based on window size to prevent crowding
    nodeRadius = Math.max(8, Math.min(20, Math.min(rect.width, rect.height) / (currentNodes.length * 1.5 || 20)));
  }

  function setGraph(nodes, edges) {
    currentNodes = nodes;
    currentEdges = edges;
    resize();
  }

  function getNodeAt(mx, my) {
    for (const n of currentNodes) {
      if (n.px === undefined || n.py === undefined) continue;
      const dx = n.px - mx;
      const dy = n.py - my;
      if (dx * dx + dy * dy <= (nodeRadius + 6) * (nodeRadius + 6)) return n;
    }
    return null;
  }

  function setHovered(node) {
    hoveredNode = node;
  }

  /* ── Drawing ── */
  let currentState = null;
  let startId = null;
  let goalId = null;

  function setState(state, sId, gId) {
    currentState = state;
    startId = sId;
    goalId = gId;
  }

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);

    // Minimize padding so grid spans the entire screen canvas
    // The panel floats on top and can be collapsed!
    let padL = 60, padT = 60, padR = 60, padB = 60;
    
    // Add slightly more padding to the bottom right where stats panel is permanently fixed
    padR = 120;
    padB = 100;

    const drawW = w - padL - padR;
    const drawH = h - padT - padB;

    for (const n of currentNodes) {
      // Map normalized coordinates [0, 1] to the safe drawing area
      n.px = padL + n.x * drawW;
      n.py = padT + n.y * drawH;
    }

    if (currentNodes.length === 0) return;

    drawEdges();
    drawNodes();
    drawParticles();
  }

  function drawEdges() {
    const pathSet = new Set();
    if (currentState && currentState.path) {
      for (let i = 0; i < currentState.path.length - 1; i++) {
        pathSet.add(currentState.path[i] + '-' + currentState.path[i + 1]);
        pathSet.add(currentState.path[i + 1] + '-' + currentState.path[i]);
      }
    }

    for (const e of currentEdges) {
      const a = currentNodes.find(n => n.id === e.from);
      const b = currentNodes.find(n => n.id === e.to);
      if (!a || !b) continue;
      
      const key = e.from + '-' + e.to;

      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);

      if (pathSet.has(key)) {
        ctx.strokeStyle = colors.path;
        ctx.lineWidth = 3;
      } else {
        let edgeColor = colors.edgeBase;
        let lineWidth = 1.5;

        if (currentState) {
          const fHas = currentState.forwardVisited.has(e.from) && currentState.forwardVisited.has(e.to);
          const bHas = currentState.backwardVisited.has(e.from) && currentState.backwardVisited.has(e.to);
          if (fHas && bHas) {
            edgeColor = colors.meeting;
            lineWidth = 2.5;
          } else if (fHas) {
            edgeColor = colors.forwardVisited;
            lineWidth = 2;
          } else if (bHas) {
            edgeColor = colors.backwardVisited;
            lineWidth = 2;
          }
        }
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = lineWidth;
      }

      ctx.stroke();

      // Minimal weight label for sparse edges
      if (e.weight > 1 || currentEdges.length < 60) {
        const mx = (a.px + b.px) / 2;
        const my = (a.py + b.py) / 2;
        
        ctx.beginPath();
        ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.fillStyle = colors.nodeBase;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = colors.edgeBase;
        ctx.stroke();

        ctx.fillStyle = '#9b9b9b';
        ctx.font = '500 10px "Inter"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(e.weight, mx, my);
      }
    }
  }

  function drawNodes() {
    for (const n of currentNodes) {
      let fillColor = colors.nodeBase;
      let strokeColor = colors.nodeStroke;
      let radius = nodeRadius;
      let textColor = colors.textDark;

      if (currentState) {
        const isFrontierF = currentState.forwardFrontier.includes(n.id);
        const isFrontierB = currentState.backwardFrontier.includes(n.id);
        const isVisitedF = currentState.forwardVisited.has(n.id);
        const isVisitedB = currentState.backwardVisited.has(n.id);
        const isMeeting = currentState.meetingNode === n.id;
        const isOnPath = currentState.path && currentState.path.includes(n.id);

        if (isMeeting) {
          fillColor = colors.meeting; strokeColor = colors.meeting; textColor = colors.textLight; radius += 2;
        } else if (isOnPath) {
          fillColor = colors.path; strokeColor = colors.path; textColor = colors.textLight;
        } else if (isFrontierF && isFrontierB) {
          fillColor = colors.meeting; strokeColor = colors.meeting; textColor = colors.textLight;
        } else if (isFrontierF) {
          fillColor = colors.forwardFrontier; strokeColor = colors.forwardVisited;
        } else if (isFrontierB) {
          fillColor = colors.backwardFrontier; strokeColor = colors.backwardVisited;
        } else if (isVisitedF && isVisitedB) {
          fillColor = '#8b5cf6'; strokeColor = '#8b5cf6'; textColor = colors.textLight;
        } else if (isVisitedF) {
          fillColor = colors.forwardVisited; strokeColor = colors.forwardVisited; textColor = colors.textLight;
        } else if (isVisitedB) {
          fillColor = colors.backwardVisited; strokeColor = colors.backwardVisited; textColor = colors.textLight;
        }
      }

      // Special overrides for start/goal
      if (n.id === startId) {
        fillColor = colors.start; strokeColor = colors.start; textColor = colors.textLight; radius += 2;
      } else if (n.id === goalId) {
        fillColor = colors.goal; strokeColor = colors.goal; textColor = colors.textLight; radius += 2;
      }

      // Hover halo
      if (hoveredNode && hoveredNode.id === n.id) {
        ctx.beginPath();
        ctx.arc(n.px, n.py, radius + 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(n.px, n.py, radius, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Node Label
      ctx.fillStyle = textColor;
      ctx.font = `500 ${Math.max(9, nodeRadius * 0.6)}px "Inter"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = n.label.length > 5 ? n.label.substring(0, 4) + '…' : n.label;
      ctx.fillText(label, n.px, n.py);
    }
  }

  let pathParticles = [];

  function spawnPathParticles(path) {
    pathParticles = [];
    if (!path || path.length < 2) return;
    
    // Add flat, minimalist flow dots along the path
    for (let i = 0; i < 5; i++) {
        pathParticles.push({
            t: (i / 5),
            speed: 0.003, 
            size: 3.5
        });
    }
  }

  function drawParticles() {
      if (!currentState || !currentState.path || currentState.path.length < 2 || pathParticles.length === 0) return;
      const path = currentState.path;
      const totalSegments = path.length - 1;

      for (const p of pathParticles) {
          p.t += p.speed;
          if (p.t > 1) p.t -= 1;
          
          const seg = p.t * totalSegments;
          const segIdx = Math.floor(seg);
          const segFrac = seg - segIdx;
          const idx = Math.min(segIdx, totalSegments - 1);
          
          const a = currentNodes.find(n => n.id === path[idx]);
          const b = currentNodes.find(n => n.id === path[Math.min(idx + 1, path.length - 1)]);
          if (!a || !b) continue;
          
          const px = a.px + (b.px - a.px) * segFrac;
          const py = a.py + (b.py - a.py) * segFrac;
          
          // Draw a clean solid dot
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          
          // Subtle halo ring
          ctx.beginPath();
          ctx.arc(px, py, p.size + 2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.lineWidth = 1;
          ctx.stroke();
      }
  }

  function animate() {
    animationPhase += 0.02;
    draw();
    requestAnimationFrame(animate);
  }

  return { init, setGraph, setState, setHovered, getNodeAt, draw, resize, spawnPathParticles };
})();
