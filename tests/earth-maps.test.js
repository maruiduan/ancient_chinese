import test from 'node:test';
import assert from 'node:assert/strict';
import { survey, turn } from '../www/earth/stations/maps.js';

test('map bearings run clockwise from north, with no direction at camp',()=>{
  assert.equal(survey(0,0).bearing,null);
  for (const [east,north,bearing] of [
    [0,1,0],[1,1,45],[1,0,90],[1,-1,135],[0,-1,180],
    [-1,-1,225],[-1,0,270],[-1,1,315],[-1,200,0],
  ]) assert.equal(survey(east,north).bearing,bearing);
});

test('straight map distance ignores altitude and survives a page turn',()=>{
  const tower=survey(300,400);
  assert.equal(tower.distance,500);
  assert.equal(tower.bearing,37);
  assert.ok(tower.height>survey(0,0).height);
  assert.equal(survey(-300,400).height,0);
  for (let angle=0;angle<4;angle++) {
    const screen=turn(300,400,angle);
    assert.equal(Math.hypot(...screen),500);
    assert.deepEqual(survey(...turn(...screen,-angle)),tower);
  }
});
