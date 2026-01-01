/* Tic-Tac-Toe with drag, click, undo/redo, save/load & AI (Minimax)
   - Author: (Intern) for SkillCraft Technology
*/

(() => {
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const turnPlayerEl = document.getElementById('turnPlayer');
  const scoreXEl = document.getElementById('scoreX');
  const scoreOEl = document.getElementById('scoreO');
  const scoreDEl = document.getElementById('scoreD');

  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const restartBtn = document.getElementById('restartBtn');
  const saveBtn = document.getElementById('saveBtn');
  const loadBtn = document.getElementById('loadBtn');

  const modeRadios = document.querySelectorAll('input[name="mode"]');

  const paletteItems = document.querySelectorAll('.palette-item');
  const dragHandle = document.querySelector('.drag-handle');
  const gameWrap = document.getElementById('game-wrap');

  // Game state
  let board = Array(9).fill(null); // 'X' | 'O' | null
  let currentPlayer = 'X';
  let vsMode = 'pvc'; // pvc | pvp
  let history = []; // array of board states for undo
  let future = []; // redo stack
  let scores = { X: 0, O: 0, D: 0 };

  // Dragging board
  let draggingBoard = false;
  let dragOffset = { x: 0, y: 0 };

  // Render board cells
  function renderBoard() {
    boardEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = i;
      cell.setAttribute('role', 'button');
      cell.tabIndex = 0;

      if (!board[i]) {
        cell.classList.add('empty');
        cell.textContent = '';
      } else {
        cell.classList.add(board[i] === 'X' ? 'mark-X' : 'mark-O');
        cell.textContent = board[i];
      }

      boardEl.appendChild(cell);
    }
    updateStatus();
  }

  // update UI status
  function updateStatus(msg) {
    const winnerData = checkWinner(board);
    if (winnerData.winner) {
      statusEl.textContent = `Winner: ${winnerData.winner}`;
      turnPlayerEl.textContent = '-';
      highlightWinning(winnerData.line);
      if (winnerData.winner === 'Draw') {
        scores.D += 1;
      } else {
        scores[winnerData.winner] += 1;
      }
      updateScores();
    } else {
      statusEl.textContent = `Turn: ${currentPlayer}`;
      turnPlayerEl.textContent = currentPlayer;
    }
  }

  // highlight win line
  function highlightWinning(line) {
    if (!line || line.length !== 3) return;
    line.forEach(i => {
      const cell = boardEl.querySelector(`.cell[data-index="${i}"]`);
      if (cell) cell.classList.add('win');
    });
  }

  // check winner
  function checkWinner(bd) {
    const lines = [
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6]
    ];
    for (const l of lines) {
      const [a,b,c] = l;
      if (bd[a] && bd[a] === bd[b] && bd[b] === bd[c]) {
        return { winner: bd[a], line: l };
      }
    }
    if (bd.every(Boolean)) return { winner: 'Draw', line: null };
    return { winner: null, line: null };
  }

  // Make move
  function makeMove(index, mark, recordHistory = true) {
    if (board[index]) return false;
    if (recordHistory) {
      history.push(board.slice());
      future = [];
    }
    board[index] = mark;
    renderBoard();
    const result = checkWinner(board);
    if (!result.winner) {
      currentPlayer = (mark === 'X') ? 'O' : 'X';
      updateStatus();
    } else {
      updateStatus();
    }
    return true;
  }

  // Undo / Redo
  undoBtn.addEventListener('click', () => {
    if (!history.length) return;
    future.push(board.slice());
    board = history.pop();
    currentPlayer = deriveCurrentFromBoard(board);
    renderBoard();
  });
  redoBtn.addEventListener('click', () => {
    if (!future.length) return;
    history.push(board.slice());
    board = future.pop();
    currentPlayer = deriveCurrentFromBoard(board);
    renderBoard();
  });

  function deriveCurrentFromBoard(bd) {
    const xCount = bd.filter(s => s === 'X').length;
    const oCount = bd.filter(s => s === 'O').length;
    return (xCount <= oCount) ? 'X' : 'O';
  }

  // Restart
  restartBtn.addEventListener('click', () => {
    history.push(board.slice());
    future = [];
    board = Array(9).fill(null);
    currentPlayer = 'X';
    renderBoard();
  });

  // Save / Load (localStorage)
  saveBtn.addEventListener('click', () => {
    const payload = { board, currentPlayer, scores, vsMode };
    localStorage.setItem('tictactoe_save', JSON.stringify(payload));
    alert('Game saved locally ✅');
  });
  loadBtn.addEventListener('click', () => {
    const raw = localStorage.getItem('tictactoe_save');
    if (!raw) return alert('No saved game found');
    const obj = JSON.parse(raw);
    board = obj.board || Array(9).fill(null);
    currentPlayer = obj.currentPlayer || 'X';
    scores = obj.scores || scores;
    vsMode = obj.vsMode || vsMode;
    // update mode UI
    document.querySelectorAll('input[name="mode"]').forEach(r => r.checked = (r.value === vsMode));
    updateScores();
    renderBoard();
    alert('Game loaded ✅');
  });

  // Score update
  function updateScores() {
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
    scoreDEl.textContent = scores.D;
  }

  // Cell click handling
  boardEl.addEventListener('click', (ev) => {
    const cell = ev.target.closest('.cell');
    if (!cell) return;
    const idx = Number(cell.dataset.index);
    const winner = checkWinner(board).winner;
    if (winner) return; // ignore clicks after game end
    if (board[idx]) return; // occupied
    // place current player's mark
    makeMove(idx, currentPlayer, true);
    // if pvc and game not over: AI move
    if (vsMode === 'pvc' && !checkWinner(board).winner) {
      setTimeout(aiMakeMove, 250);
    }
  });

  // keyboard support for accessibility
  boardEl.addEventListener('keydown', (ev) => {
    if (!ev.target.classList.contains('cell')) return;
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      ev.target.click();
    }
  });

  // Mode change
  modeRadios.forEach(r => r.addEventListener('change', (e) => {
    vsMode = e.target.value;
    // restart game for clarity
    history.push(board.slice());
    board = Array(9).fill(null);
    currentPlayer = 'X';
    renderBoard();
  }));

  // Drag & Drop placement from palette to cell
  paletteItems.forEach(item => {
    item.addEventListener('dragstart', (ev) => {
      ev.dataTransfer.setData('text/plain', item.dataset.mark);
      // nice effect
      ev.dataTransfer.effectAllowed = 'copy';
    });
  });

  boardEl.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'copy';
  });

  boardEl.addEventListener('drop', (ev) => {
    ev.preventDefault();
    const mark = ev.dataTransfer.getData('text/plain');
    const cell = ev.target.closest('.cell');
    if (!cell) return;
    const idx = Number(cell.dataset.index);
    if (board[idx]) return;
    // If playing PVC, only allow player to place their mark if it matches currentPlayer
    // But palette allows both marks; to keep logic sane: we place currentPlayer only
    // and ignore the palette mark if it doesn't match current player.
    // Alternatively, allow palette placement for either when PvP.
    if (vsMode === 'pvc') {
      // force player's mark:
      makeMove(idx, currentPlayer, true);
      if (!checkWinner(board).winner) setTimeout(aiMakeMove, 250);
    } else {
      // PvP: use dragged mark
      makeMove(idx, mark, true);
    }
  });

  // Drag whole board around
  dragHandle.addEventListener('pointerdown', (ev) => {
    draggingBoard = true;
    dragOffset.x = ev.clientX;
    dragOffset.y = ev.clientY;
    dragHandle.setPointerCapture(ev.pointerId);
    dragHandle.style.cursor = 'grabbing';
  });

  document.addEventListener('pointermove', (ev) => {
    if (!draggingBoard) return;
    const dx = ev.clientX - dragOffset.x;
    const dy = ev.clientY - dragOffset.y;
    // move the board area slightly by changing transform on board-area container
    const boardArea = document.querySelector('.board-area');
    const prev = boardArea.dataset.translate ? JSON.parse(boardArea.dataset.translate) : { x: 0, y: 0 };
    const nx = prev.x + dx;
    const ny = prev.y + dy;
    boardArea.style.transform = `translate(${nx}px, ${ny}px)`;
    boardArea.dataset.translate = JSON.stringify({ x: nx, y: ny });
    dragOffset.x = ev.clientX;
    dragOffset.y = ev.clientY;
  });

  document.addEventListener('pointerup', (ev) => {
    if (!draggingBoard) return;
    draggingBoard = false;
    dragHandle.releasePointerCapture?.(ev.pointerId);
    dragHandle.style.cursor = 'grab';
  });

  // AI: Minimax algorithm (unbeatable)
  function aiMakeMove() {
    // do not act if game ended
    if (checkWinner(board).winner) return;
    const aiMark = (currentPlayer === 'X') ? 'X' : 'O';
    // When human just played, currentPlayer would be the AI mark now.
    // But depending on makeMove logic, ensure ai plays as currentPlayer
    const best = findBestMove(board, currentPlayer);
    if (best.index !== undefined) {
      makeMove(best.index, currentPlayer, true);
    }
  }

  // Minimax helper
  function findBestMove(bd, player) {
    const opponent = (player === 'X') ? 'O' : 'X';
    const winner = checkWinner(bd).winner;
    if (winner === 'X') return { score: (player === 'X') ? 1 : -1 };
    if (winner === 'O') return { score: (player === 'O') ? 1 : -1 };
    if (winner === 'Draw') return { score: 0 };

    const moves = [];
    for (let i = 0; i < 9; i++) {
      if (!bd[i]) {
        const copy = bd.slice();
        copy[i] = player;
        const result = findBestMove(copy, opponent);
        moves.push({ index: i, score: -result.score });
      }
    }
    // choose the move with highest score
    let bestMove = moves[0];
    for (const m of moves) {
      if (m.score > bestMove.score) bestMove = m;
    }
    return bestMove || { index: Math.floor(Math.random()*9), score: 0 };
  }

  // initial render
  renderBoard();
  updateScores();

  // optionally let computer start as 'O' after reset if desired
  // For now X always starts.

  // Accessibility: keyboard to choose mode and control
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
      ev.preventDefault(); undoBtn.click();
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
      ev.preventDefault(); redoBtn.click();
    }
  });

})();
