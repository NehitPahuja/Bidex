/**
 * app.js — Main application controller.
 * Wires up UI controls, graph data, search algorithms, and renderer.
 */

(function () {
  'use strict';

  // ── DOM refs ──
  const mapSelect   = document.getElementById('map-select');
  const startSelect = document.getElementById('start-select');
  const goalSelect  = document.getElementById('goal-select');
  const speedRange  = document.getElementById('speed-range');
  const btnRun      = document.getElementById('btn-run');
  const btnStep     = document.getElementById('btn-step');
  const btnReset    = document.getElementById('btn-reset');
  const btnCompare  = document.getElementById('btn-compare');
  const canvasEl    = document.getElementById('graph-canvas');
  const overlay     = document.getElementById('canvas-overlay');
  const tooltip     = document.getElementById('canvas-tooltip');

  // Stats
  const statusIndicator = document.querySelector('.status-indicator');
  const valStatus   = document.getElementById('val-status');
  const valStep     = document.getElementById('val-step');
  const valForward  = document.getElementById('val-forward');
  const valBackward = document.getElementById('val-backward');
  const valTotal    = document.getElementById('val-total');
  const valPath     = document.getElementById('val-path');

  // Comparison
  const compSection = document.getElementById('comparison-section');
  const barBi       = document.getElementById('bar-bi');
  const barBfs      = document.getElementById('bar-bfs');
  const compareBi   = document.getElementById('compare-bi');
  const compareBfs  = document.getElementById('compare-bfs');
  const savingsText = document.getElementById('savings-text');

  // ── State ──
  let currentGraph = null;
  let searchSteps  = [];
  let currentStepIdx = -1;
  let animationTimer = null;
  let isRunning = false;

  // ── Init ──
  Renderer.init(canvasEl);
  loadMap('city');

  // ── Event Listeners ──
  const routePanel = document.getElementById('route-panel');
  const panelToggle = document.getElementById('panel-toggle');
  
  panelToggle.addEventListener('click', () => {
    routePanel.classList.toggle('collapsed');
    Renderer.resize();
  });

  mapSelect.addEventListener('change', () => {
    loadMap(mapSelect.value);
  });

  startSelect.addEventListener('change', updateSelections);
  goalSelect.addEventListener('change', updateSelections);

  btnRun.addEventListener('click', runSearch);
  btnStep.addEventListener('click', stepSearch);
  btnReset.addEventListener('click', resetSearch);
  btnCompare.addEventListener('click', showComparison);

  // Canvas interactions
  canvasEl.addEventListener('mousemove', (e) => {
    const rect = canvasEl.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const node = Renderer.getNodeAt(mx, my);
    Renderer.setHovered(node);
    canvasEl.style.cursor = node ? 'pointer' : 'default';

    if (node) {
      tooltip.style.display = 'block';
      tooltip.style.left = (e.clientX - canvasEl.parentElement.getBoundingClientRect().left) + 'px';
      tooltip.style.top = (e.clientY - canvasEl.parentElement.getBoundingClientRect().top) + 'px';
      
      // Clean tooltip content
      tooltip.innerHTML = `${node.label} (${node.id})`;
    } else {
      tooltip.style.display = 'none';
    }
  });

  canvasEl.addEventListener('click', (e) => {
    const rect = canvasEl.getBoundingClientRect();
    const node = Renderer.getNodeAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!node || isRunning) return;

    if (!startSelect.value || startSelect.value === goalSelect.value) {
      startSelect.value = node.id;
    } else if (!goalSelect.value || goalSelect.value === startSelect.value) {
      goalSelect.value = node.id;
    } else {
      goalSelect.value = node.id;
    }
    updateSelections();
  });

  canvasEl.addEventListener('mouseleave', () => {
    Renderer.setHovered(null);
    tooltip.style.display = 'none';
  });

  // ── Functions ──

  function loadMap(preset) {
    stopAnimation();
    let data;
    switch (preset) {
      case 'city':   data = GraphData.cityGrid(); break;
      case 'metro':  data = GraphData.metroNetwork(); break;
      case 'random': data = GraphData.randomGraph(); break;
      case 'maze':   data = GraphData.mazeLike(); break;
      default:       data = GraphData.cityGrid();
    }

    currentGraph = data;
    Renderer.setGraph(data.nodes, data.edges);

    // Populate node selects
    populateSelects(data.nodes);

    // Auto-select start and goal
    startSelect.value = data.nodes[0].id;
    goalSelect.value = data.nodes[data.nodes.length - 1].id;
    updateSelections();

    overlay.classList.add('hidden');
    resetStats();
    compSection.style.display = 'none';
  }

  function populateSelects(nodes) {
    startSelect.innerHTML = '';
    goalSelect.innerHTML = '';
    for (const n of nodes) {
      const opt1 = new Option(`${n.label} (${n.id})`, n.id);
      const opt2 = new Option(`${n.label} (${n.id})`, n.id);
      startSelect.add(opt1);
      goalSelect.add(opt2);
    }
  }

  function updateSelections() {
    const sId = parseInt(startSelect.value);
    const gId = parseInt(goalSelect.value);
    Renderer.setState(null, sId, gId);
    resetStats();
    searchSteps = [];
    currentStepIdx = -1;
  }

  function runSearch() {
    if (isRunning) { stopAnimation(); return; }

    const sId = parseInt(startSelect.value);
    const gId = parseInt(goalSelect.value);

    if (sId === gId) {
      setStatus('Same Node', 'var(--text-secondary)', false);
      return;
    }

    // Generate all steps
    searchSteps = SearchAlgorithms.bidirectionalBFS(currentGraph.nodes, currentGraph.edges, sId, gId);
    currentStepIdx = 0;

    isRunning = true;
    btnRun.textContent = 'Pause';
    btnStep.disabled = true;
    setStatus('Running', 'var(--color-start)', true);

    const speedVal = parseInt(speedRange.value);
    const delay = Math.max(150, 1500 - speedVal * 135);

    animationTimer = setInterval(() => {
      if (currentStepIdx < searchSteps.length) {
        applyStep(searchSteps[currentStepIdx]);
        currentStepIdx++;
      }
      if (currentStepIdx >= searchSteps.length) {
        stopAnimation();
        const last = searchSteps[searchSteps.length - 1];
        if (last.path) {
          setStatus('Path Found', 'var(--path-color)', true);
          Renderer.spawnPathParticles(last.path);
        } else {
          setStatus('No Path', 'var(--color-goal)', false);
        }
      }
    }, delay);
  }

  function stepSearch() {
    const sId = parseInt(startSelect.value);
    const gId = parseInt(goalSelect.value);

    if (sId === gId) {
      setStatus('Same Node', 'var(--text-secondary)', false);
      return;
    }

    if (searchSteps.length === 0) {
      searchSteps = SearchAlgorithms.bidirectionalBFS(currentGraph.nodes, currentGraph.edges, sId, gId);
      currentStepIdx = 0;
    }

    if (currentStepIdx < searchSteps.length) {
      applyStep(searchSteps[currentStepIdx]);
      currentStepIdx++;
      setStatus('Stepping', 'var(--color-start)', true);

      if (currentStepIdx >= searchSteps.length) {
        const last = searchSteps[searchSteps.length - 1];
        if (last.path) {
          setStatus('Path Found', 'var(--path-color)', true);
          Renderer.spawnPathParticles(last.path);
        } else {
          setStatus('No Path', 'var(--color-goal)', false);
        }
      }
    }
  }

  function applyStep(step) {
    const sId = parseInt(startSelect.value);
    const gId = parseInt(goalSelect.value);
    Renderer.setState(step, sId, gId);

    // Update stats
    valStep.textContent = currentStepIdx + 1;
    valForward.textContent = step.forwardVisited.size;
    valBackward.textContent = step.backwardVisited.size;
    valTotal.textContent = step.forwardVisited.size + step.backwardVisited.size;

    if (step.path) {
      valPath.textContent = step.path.length - 1;
    } else {
      valPath.textContent = '—';
    }
  }

  function stopAnimation() {
    if (animationTimer) {
      clearInterval(animationTimer);
      animationTimer = null;
    }
    isRunning = false;
    btnRun.textContent = 'Run';
    btnStep.disabled = false;
  }

  function resetSearch() {
    stopAnimation();
    searchSteps = [];
    currentStepIdx = -1;
    const sId = parseInt(startSelect.value);
    const gId = parseInt(goalSelect.value);
    Renderer.setState(null, sId, gId);
    resetStats();
    compSection.style.display = 'none';
  }

  function resetStats() {
    setStatus('Idle', 'var(--text-secondary)', false);
    valStep.textContent = '0';
    valForward.textContent = '0';
    valBackward.textContent = '0';
    valTotal.textContent = '0';
    valPath.textContent = '—';
  }

  function setStatus(text, color, activeStatusClass) {
    valStatus.textContent = text;
    valStatus.style.color = color;
    
    if (activeStatusClass) {
      statusIndicator.classList.add('active');
    } else {
      statusIndicator.classList.remove('active');
    }
  }

  function showComparison() {
    const sId = parseInt(startSelect.value);
    const gId = parseInt(goalSelect.value);

    if (sId === gId) return;

    // Run both algorithms
    const biSteps = SearchAlgorithms.bidirectionalBFS(currentGraph.nodes, currentGraph.edges, sId, gId);
    const lastBi = biSteps[biSteps.length - 1];
    const biExplored = lastBi.forwardVisited.size + lastBi.backwardVisited.size;

    const bfsResult = SearchAlgorithms.standardBFS(currentGraph.nodes, currentGraph.edges, sId, gId);
    const bfsExplored = bfsResult.explored;

    // Show comparison
    compSection.style.display = 'block';
    const maxVal = Math.max(biExplored, bfsExplored);

    compareBi.textContent = biExplored;
    compareBfs.textContent = bfsExplored;

    // Animate bars
    setTimeout(() => {
      barBi.style.width = (biExplored / maxVal * 100) + '%';
      barBfs.style.width = (bfsExplored / maxVal * 100) + '%';
    }, 50);

    if (bfsExplored > 0) {
      const saved = Math.round((1 - biExplored / bfsExplored) * 100);
      if (saved > 0) {
        savingsText.textContent = `Bidirectional is ${saved}% faster`;
        savingsText.style.color = 'var(--path-color)';
      } else if (saved === 0) {
        savingsText.textContent = 'Searches tied';
        savingsText.style.color = 'var(--text-secondary)';
      } else {
        savingsText.textContent = `Standard BFS was ${-saved}% faster`;
        savingsText.style.color = 'var(--color-goal)';
      }
    }

    if (!lastBi.path) {
      savingsText.textContent = 'No path exists';
      savingsText.style.color = 'var(--color-goal)';
    }
  }

})();
