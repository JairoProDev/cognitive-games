import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { addDays, isSameDay } from 'date-fns';
import { generateSudoku6x6 } from './games/sudoku';
import { SudokuGenerator } from './games/sudoku-generator';

const prisma = new PrismaClient();
const app = Fastify({ logger: true });

await app.register(cors, { origin: true, credentials: true });

// Simple dev auth: creates or returns a user by email
app.post('/auth/dev', async (request, reply) => {
  const body = request.body as { email?: string; name?: string };
  const email = body?.email?.toLowerCase();
  if (!email) return reply.code(400).send({ error: 'email required' });

  const user = await prisma.user.upsert({
    where: { email },
    create: { email, name: body?.name ?? null },
    update: { name: body?.name ?? null }
  });
  return { user };
});

// Return today session for the user; create scaffold if not exists
app.get('/session/today', async (request, reply) => {
  const userId = (request.headers['x-user-id'] as string) ?? '';
  if (!userId) return reply.code(401).send({ error: 'x-user-id required' });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return reply.code(404).send({ error: 'user not found' });

  const today = new Date();
  let session = await prisma.dailySession.findFirst({
    where: { userId, date: { gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()) } },
    orderBy: { date: 'desc' }
  });

  if (!session || !isSameDay(session.date, today)) {
    session = await prisma.dailySession.create({
      data: {
        userId,
        date: today,
        // For MVP, a single placeholder game/level reference
        gameKey: 'sudoku',
        levelIndex: 0,
        status: 'pending'
      }
    });
  }

  const streak = await prisma.streak.findUnique({ where: { userId } });
  return { session, streak };
});

// Generate Sudoku 6x6 puzzle (legacy simple generator)
app.get('/game/sudoku6x6', async (request, reply) => {
  const holes = Number((request.query as any)?.holes ?? 14);
  const puzzle = generateSudoku6x6(Math.min(Math.max(holes, 8), 24));
  return puzzle;
});

// Professional Sudoku generator with difficulty classification
app.get('/game/sudoku6x6/pro', async (request, reply) => {
  const { difficulty = 'medium', symmetric = 'false' } = request.query as any;
  
  try {
    // For now, use the simple generator as fallback while we debug the complex one
    const holes = difficulty === 'easy' ? 12 : difficulty === 'medium' ? 16 : difficulty === 'hard' ? 20 : 24;
    const simplePuzzle = generateSudoku6x6(holes);
    
    return {
      size: 6,
      subgrid: { rows: 2, cols: 3 },
      puzzle: simplePuzzle.puzzle,
      solution: simplePuzzle.solution,
      difficulty: difficulty,
      techniquesUsed: ['Simple Generation'],
      clues: simplePuzzle.puzzle.flat().filter(v => v !== 0).length
    };
    
    /* TODO: Re-enable professional generator once solver is fixed
    const generator = new SudokuGenerator(6);
    let puzzle;
    
    if (symmetric === 'true') {
      puzzle = generator.generateSymmetricPuzzle(difficulty);
    } else {
      puzzle = generator.generatePuzzle(difficulty);
    }
    
    if (!puzzle || !puzzle.puzzle || !puzzle.solution) {
      throw new Error('Invalid puzzle generated');
    }
    
    return {
      size: 6,
      subgrid: { rows: 2, cols: 3 },
      puzzle: puzzle.puzzle,
      solution: puzzle.solution,
      difficulty: puzzle.difficulty,
      techniquesUsed: puzzle.techniquesUsed,
      clues: puzzle.clues
    };
    */
  } catch (error) {
    console.error('Puzzle generation error:', error);
    reply.code(500).send({ 
      error: 'Failed to generate puzzle',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Generate puzzle batch for caching
app.get('/game/sudoku6x6/batch', async (request, reply) => {
  const { count = 5, difficulty = 'medium' } = request.query as any;
  const generator = new SudokuGenerator(6);
  
  try {
    const puzzles = generator.generatePuzzleBatch(Number(count), difficulty);
    return {
      puzzles: puzzles.map(p => ({
        size: 6,
        subgrid: { rows: 2, cols: 3 },
        puzzle: p.puzzle,
        solution: p.solution,
        difficulty: p.difficulty,
        techniquesUsed: p.techniquesUsed,
        clues: p.clues
      }))
    };
  } catch (error) {
    reply.code(500).send({ error: 'Failed to generate puzzle batch' });
  }
});

// Complete today session and update streak
app.post('/session/complete', async (request, reply) => {
  const userId = (request.headers['x-user-id'] as string) ?? '';
  if (!userId) return reply.code(401).send({ error: 'x-user-id required' });
  const now = new Date();

  const session = await prisma.dailySession.findFirst({
    where: { userId, date: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) } },
    orderBy: { date: 'desc' }
  });
  if (!session) return reply.code(404).send({ error: 'no session for today' });
  if (session.status === 'completed') return reply.code(200).send({ session });

  const updated = await prisma.dailySession.update({
    where: { id: session.id },
    data: { status: 'completed', completedAt: now }
  });

  // streak handling
  let streak = await prisma.streak.findUnique({ where: { userId } });
  if (!streak) {
    streak = await prisma.streak.create({ data: { userId, count: 1, lastCompletedAt: now } });
  } else {
    const last = streak.lastCompletedAt;
    const yesterday = addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), -1);
    const continued = last && isSameDay(last, yesterday);
    const today = isSameDay(last ?? new Date(0), now);
    const nextCount = today ? streak.count : continued ? streak.count + 1 : 1;
    streak = await prisma.streak.update({
      where: { userId },
      data: { count: nextCount, lastCompletedAt: now }
    });
  }

  return { session: updated, streak };
});

const port = Number(process.env.PORT ?? 4000);
app.listen({ port, host: '0.0.0.0' }).then(() => {
  console.log(`API listening on http://localhost:${port}`);
});


