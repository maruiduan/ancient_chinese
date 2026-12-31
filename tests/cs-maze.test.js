import test from 'node:test';
import assert from 'node:assert/strict';
import { garden, searchMaze } from '../www/cs/stations/maze.js';

const distance = (a,b) => Math.abs(a % 8 - b % 8) + Math.abs((a >> 3) - (b >> 3));

test('an open maze reveals every square in a wave, stopping after the cheese wave', () => {
  for (let start = 0; start < 64; start++) for (let goal = 0; goal < 64; goal++) {
    const { distances, path, steps } = searchMaze({start, goal, walls: new Set()});
    assert.equal(steps, distance(start, goal));
    assert.equal(path.length, steps + 1);
    distances.forEach((d,i) => {
      const taxicab = distance(start, i);
      assert.equal(d, taxicab <= steps ? taxicab : -1);
    });
  }
});

test('each garden has a shortest route through open, edge-adjacent squares', () => {
  for (const [i, expected] of [22, 16, 14].entries()) {
    const board = garden(i);
    const { distances, path, steps } = searchMaze(board);
    assert.equal(steps, expected);
    assert.equal(path[0], board.start);
    assert.equal(path.at(-1), board.goal);
    assert.equal(path.length, expected + 1);
    path.forEach((cell, j) => {
      if (j) assert.equal(distance(path[j-1], cell), 1);
      assert.equal(distances[cell], j);
    });
    for (const wall of board.walls) assert.equal(distances[wall], -1);
    assert.deepEqual(board, garden(i));
  }
});

test('the final empty wave detects an isolated mouse and an isolated cheese', () => {
  const walls = new Set([6,15]);
  const result = searchMaze({start: 7, goal: 56, walls});
  assert.deepEqual(result.path, []);
  assert.equal(result.steps, 1);
  assert.deepEqual(result.distances.filter(n => n >= 0), [0]);
  // Horizontal moves must never wrap from cell 8 to cell 7 across the edge.
  const other = searchMaze({start: 8, goal: 7, walls});
  assert.deepEqual(other.path, []);
  assert.equal(other.distances[7], -1);
  assert.equal(other.steps, Math.max(...other.distances) + 1);
});

test('closing an opening cuts off the route and a new opening can shorten it', () => {
  const board = garden(0);
  board.walls.add(42);
  assert.deepEqual(searchMaze(board).path, []);
  board.walls.delete(42);
  board.walls.delete(35);
  assert.equal(searchMaze(board).steps, 14);
  assert.equal(searchMaze(garden(0)).steps, 22);
});
