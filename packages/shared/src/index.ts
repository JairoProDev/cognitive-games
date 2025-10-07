export type DailyStatus = 'pending' | 'completed';

export interface UserDTO {
  id: string;
  email: string;
  name?: string | null;
  createdAt: string;
}

export interface StreakDTO {
  userId: string;
  count: number;
  lastCompletedAt?: string | null;
}

export interface DailySessionDTO {
  id: string;
  userId: string;
  date: string;
  gameKey: string;
  levelIndex: number;
  status: DailyStatus;
  completedAt?: string | null;
  createdAt: string;
}

export interface TodaySessionResponse {
  session: DailySessionDTO;
  streak?: StreakDTO | null;
}

export interface CompleteSessionResponse {
  session: DailySessionDTO;
  streak: StreakDTO;
}

// Sudoku shared types
export interface SudokuPuzzle6x6DTO {
  size: 6;
  subgrid: { rows: 2; cols: 3 };
  puzzle: number[][]; // 0 for empty
  solution: number[][];
}



