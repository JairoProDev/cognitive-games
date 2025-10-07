// Professional Sudoku Generator using the "Sculptor Method"
// Generates complete solution first, then strategically removes numbers

import { SudokuSolver, Difficulty, SolveResult } from './sudoku-solver';

export interface GeneratedPuzzle {
  puzzle: number[][];
  solution: number[][];
  difficulty: Difficulty;
  techniquesUsed: string[];
  clues: number;
}

export class SudokuGenerator {
  private size: number;
  private boxSize: number;
  private solver: SudokuSolver;

  constructor(size: number = 6) {
    this.size = size;
    this.boxSize = Math.sqrt(size);
    this.solver = new SudokuSolver(size);
  }

  public generatePuzzle(targetDifficulty: Difficulty = 'medium', minClues: number = 8): GeneratedPuzzle {
    // Step 1: Generate a complete valid solution
    const solution = this.generateCompleteSolution();
    
    // Step 2: Create a copy to work with
    const puzzle = solution.map(row => [...row]);
    
    // Step 3: Create list of all positions and shuffle
    const positions = this.getAllPositions();
    this.shuffleArray(positions);
    
    // Step 4: The Sculptor Method - remove numbers strategically
    let currentDifficulty: Difficulty = 'easy';
    let cluesRemoved = 0;
    const maxAttempts = positions.length;
    let attempts = 0;
    
    for (const { row, col } of positions) {
      if (attempts >= maxAttempts) break;
      
      // Store the current value
      const originalValue = puzzle[row][col];
      
      // Remove the number
      puzzle[row][col] = 0;
      
      // Test if puzzle still has unique solution
      const testResult = this.testPuzzle(puzzle, solution);
      
      if (testResult.isValid && testResult.difficulty !== 'easy' || currentDifficulty === 'easy') {
        // Valid removal
        cluesRemoved++;
        currentDifficulty = this.getHigherDifficulty(currentDifficulty, testResult.difficulty);
        
        // Check if we've reached target difficulty
        if (this.hasReachedDifficulty(currentDifficulty, targetDifficulty)) {
          break;
        }
        
        // Check if we have minimum clues
        if (this.size * this.size - cluesRemoved <= minClues) {
          break;
        }
      } else {
        // Invalid removal, restore the number
        puzzle[row][col] = originalValue;
      }
      
      attempts++;
    }
    
    // Final validation
    const finalResult = this.testPuzzle(puzzle, solution);
    
    return {
      puzzle,
      solution,
      difficulty: finalResult.difficulty,
      techniquesUsed: finalResult.techniquesUsed,
      clues: this.size * this.size - cluesRemoved
    };
  }

  private generateCompleteSolution(): number[][] {
    const board = Array(this.size).fill(null).map(() => Array(this.size).fill(0));
    
    // Use backtracking to generate a complete solution
    this.fillBoard(board, 0, 0);
    
    return board;
  }

  private fillBoard(board: number[][], row: number, col: number): boolean {
    if (row === this.size) {
      return true; // Board is complete
    }
    
    if (col === this.size) {
      return this.fillBoard(board, row + 1, 0);
    }
    
    if (board[row][col] !== 0) {
      return this.fillBoard(board, row, col + 1);
    }
    
    // Try numbers 1 to size in random order
    const numbers = Array.from({length: this.size}, (_, i) => i + 1);
    this.shuffleArray(numbers);
    
    for (const num of numbers) {
      if (this.isValidPlacement(board, row, col, num)) {
        board[row][col] = num;
        
        if (this.fillBoard(board, row, col + 1)) {
          return true;
        }
        
        board[row][col] = 0;
      }
    }
    
    return false;
  }

  private isValidPlacement(board: number[][], row: number, col: number, num: number): boolean {
    // Check row
    for (let c = 0; c < this.size; c++) {
      if (board[row][c] === num) return false;
    }
    
    // Check column
    for (let r = 0; r < this.size; r++) {
      if (board[r][col] === num) return false;
    }
    
    // Check box
    const boxRow = Math.floor(row / this.boxSize) * this.boxSize;
    const boxCol = Math.floor(col / this.boxSize) * this.boxSize;
    
    for (let r = boxRow; r < boxRow + this.boxSize; r++) {
      for (let c = boxCol; c < boxCol + this.boxSize; c++) {
        if (board[r][c] === num) return false;
      }
    }
    
    return true;
  }

  private getAllPositions(): { row: number; col: number }[] {
    const positions: { row: number; col: number }[] = [];
    
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        positions.push({ row: r, col: c });
      }
    }
    
    return positions;
  }

  private shuffleArray<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  private testPuzzle(puzzle: number[][], originalSolution: number[][]): SolveResult {
    try {
      this.solver.setBoard(puzzle);
      const result = this.solver.solve();
      
      // Check if solution matches original
      if (result.solved && result.solution) {
        const matches = this.arraysEqual(result.solution, originalSolution);
        return {
          ...result,
          solved: matches
        };
      }
      
      return result;
    } catch (error) {
      console.error('Solver error:', error);
      return {
        solved: false,
        difficulty: 'easy',
        techniquesUsed: [],
        multipleSolutions: false
      };
    }
  }

  private arraysEqual(a: number[][], b: number[][]): boolean {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (a[r][c] !== b[r][c]) return false;
      }
    }
    return true;
  }

  private getHigherDifficulty(a: Difficulty, b: Difficulty): Difficulty {
    const order = ['easy', 'medium', 'hard', 'expert'];
    const aIndex = order.indexOf(a);
    const bIndex = order.indexOf(b);
    return aIndex > bIndex ? a : b;
  }

  private hasReachedDifficulty(current: Difficulty, target: Difficulty): boolean {
    const order = ['easy', 'medium', 'hard', 'expert'];
    const currentIndex = order.indexOf(current);
    const targetIndex = order.indexOf(target);
    return currentIndex >= targetIndex;
  }

  // Generate multiple puzzles for caching
  public generatePuzzleBatch(count: number, difficulty: Difficulty): GeneratedPuzzle[] {
    const puzzles: GeneratedPuzzle[] = [];
    
    for (let i = 0; i < count; i++) {
      try {
        const puzzle = this.generatePuzzle(difficulty);
        puzzles.push(puzzle);
      } catch (error) {
        console.warn(`Failed to generate puzzle ${i + 1}:`, error);
      }
    }
    
    return puzzles;
  }

  // Generate puzzle with symmetry (more elegant)
  public generateSymmetricPuzzle(targetDifficulty: Difficulty = 'medium'): GeneratedPuzzle {
    const solution = this.generateCompleteSolution();
    const puzzle = solution.map(row => [...row]);
    
    // Create symmetric positions
    const positions = this.getSymmetricPositions();
    this.shuffleArray(positions);
    
    let currentDifficulty: Difficulty = 'easy';
    let cluesRemoved = 0;
    
    for (const { row, col } of positions) {
      const originalValue = puzzle[row][col];
      puzzle[row][col] = 0;
      
      const testResult = this.testPuzzle(puzzle, solution);
      
      if (testResult.isValid) {
        cluesRemoved++;
        currentDifficulty = this.getHigherDifficulty(currentDifficulty, testResult.difficulty);
        
        if (this.hasReachedDifficulty(currentDifficulty, targetDifficulty)) {
          break;
        }
      } else {
        puzzle[row][col] = originalValue;
      }
    }
    
    const finalResult = this.testPuzzle(puzzle, solution);
    
    return {
      puzzle,
      solution,
      difficulty: finalResult.difficulty,
      techniquesUsed: finalResult.techniquesUsed,
      clues: this.size * this.size - cluesRemoved
    };
  }

  private getSymmetricPositions(): { row: number; col: number }[] {
    const positions: { row: number; col: number }[] = [];
    
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        // Add both the position and its symmetric counterpart
        positions.push({ row: r, col: c });
        positions.push({ row: this.size - 1 - r, col: this.size - 1 - c });
      }
    }
    
    // Remove duplicates
    const uniquePositions = positions.filter((pos, index, self) => 
      index === self.findIndex(p => p.row === pos.row && p.col === pos.col)
    );
    
    return uniquePositions;
  }
}
