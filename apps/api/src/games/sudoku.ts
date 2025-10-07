// Sudoku 6x6 generator (subgrids 2x3). Returns a puzzle with some cells removed and the full solution.

export interface SudokuPuzzle6x6 {
  size: 6;
  subgrid: { rows: 2; cols: 3 };
  puzzle: number[][]; // 0 for empty
  solution: number[][];
}

function deepClone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

function generateBaseSolution6x6(): number[][] {
  // Base Latin pattern for 6x6 with 2x3 boxes
  const base = [1,2,3,4,5,6];
  const rowShifts = [0, 3, 1, 4, 2, 5];
  const grid: number[][] = [];
  for (let r = 0; r < 6; r++) {
    const shift = rowShifts[r];
    const row = base.map((_, i) => base[(i + shift) % 6]);
    grid.push(row);
  }
  return grid;
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function permuteRowsWithinBands(grid: number[][]): void {
  // Bands: rows 0-1, 2-3, 4-5
  [[0,1],[2,3],[4,5]].forEach(([a,b]) => {
    const order = shuffle([a,b]);
    const [r1, r2] = order;
    // swap into positions a,b
    const ra = deepClone(grid[r1]);
    const rb = deepClone(grid[r2]);
    grid[a] = ra;
    grid[b] = rb;
  });
}

function permuteColsWithinStacks(grid: number[][]): void {
  // Stacks: cols 0-2, 3-5 (size 3 each because subgrid cols=3)
  [[0,1,2],[3,4,5]].forEach((stack) => {
    const order = shuffle(stack.slice());
    const copy = grid.map(r => r.slice());
    for (let r = 0; r < 6; r++) {
      for (let i = 0; i < stack.length; i++) {
        grid[r][stack[i]] = copy[r][order[i]];
      }
    }
  });
}

function permuteSymbols(grid: number[][]): void {
  const symbols = shuffle([1,2,3,4,5,6]);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      grid[r][c] = symbols[grid[r][c]-1];
    }
  }
}

export function generateSudoku6x6(holes: number = 14): SudokuPuzzle6x6 {
  const solution = generateBaseSolution6x6();
  permuteRowsWithinBands(solution);
  permuteColsWithinStacks(solution);
  permuteSymbols(solution);

  const puzzle = solution.map(r => r.slice());

  // remove "holes" cells randomly ensuring at least one clue per row/col
  const positions = shuffle(Array.from({ length: 36 }, (_, i) => i));
  let removed = 0;
  for (const pos of positions) {
    if (removed >= holes) break;
    const r = Math.floor(pos / 6);
    const c = pos % 6;
    const backup = puzzle[r][c];
    if (backup === 0) continue;

    // tentatively remove
    puzzle[r][c] = 0;
    // cheap guard: keep at least 1 number in row and col
    const rowClues = puzzle[r].filter(v => v !== 0).length;
    const colClues = puzzle.map(row => row[c]).filter(v => v !== 0).length;
    if (rowClues === 0 || colClues === 0) {
      puzzle[r][c] = backup; // revert
      continue;
    }
    removed++;
  }

  return {
    size: 6,
    subgrid: { rows: 2, cols: 3 },
    puzzle,
    solution
  };
}

export function isSolved6x6(board: number[][]): boolean {
  const size = 6;
  // rows
  for (let r = 0; r < size; r++) {
    const s = new Set(board[r]);
    if (s.size !== size || s.has(0)) return false;
  }
  // cols
  for (let c = 0; c < size; c++) {
    const s = new Set(board.map(r => r[c]));
    if (s.size !== size || s.has(0)) return false;
  }
  // subgrids 2x3
  for (let br = 0; br < size; br += 2) {
    for (let bc = 0; bc < size; bc += 3) {
      const s = new Set<number>();
      for (let r = br; r < br + 2; r++) {
        for (let c = bc; c < bc + 3; c++) {
          s.add(board[r][c]);
        }
      }
      if (s.size !== size) return false;
    }
  }
  return true;
}


