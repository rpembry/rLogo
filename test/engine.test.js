"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {run} = require("../web/engine.js");

function events(source) {
  return Array.from(run(source)).filter(e => e.op !== "tick");
}

function values(source) {
  return events(source).map(e => e.args[0]);
}

function demo(n) {
  return fs.readFileSync(path.join(__dirname, "../archive/site", `demo${n}.logo`), "utf8");
}

test("the original demos 1–5 repeat their drawings after a four-second pause", () => {
  const forwards = [121, 65, 49, 37, 55];
  for (let n = 1; n <= forwards.length; n++) {
    const program = run(demo(n));
    for (let cycle = 0; cycle < 2; cycle++) {
      let count = 0;
      for (let i = 0; ; i++) {
        assert.ok(i < 500, `demo ${n} failed to pause`);
        const {op, args} = program.next().value;
        if (op === "forward") count++;
        if (op === "pause") {
          assert.equal(count, forwards[n - 1]);
          assert.deepEqual(args, [4000]);
          break;
        }
      }
    }
    program.return();
  }
});

test("Growing Flower draws all 15 flowers and restores the background", () => {
  const result = events(demo(6));
  assert.deepEqual(result.filter(e => e.op === "back").map(e => e.args[0]),
    Array.from({length: 15}, (_, i) => 60 + 5 * i));
  assert.equal(result.filter(e => e.op === "forward").length, 15 * (1 + 18 * 6));
  assert.equal(result.filter(e => e.op === "paint").length, 15);
  assert.equal(result.filter(e => e.op === "pause" && e.args[0] === 100).length, 15);
  assert.deepEqual(result.slice(-3), [
    {op: "setbackcolor", args: [255, 255, 255]},
    {op: "auto", args: []}, {op: "showturtle", args: []},
  ]);
});

test("Rolling Shapes animates 22 frames each of a triangle through a heptagon", () => {
  const result = events(demo(7));
  let frame = 0, sides = 0;
  for (const {op, args} of result) {
    if (op === "forward") sides++;
    if (op === "paint") {
      assert.equal(sides, 3 + Math.floor(frame++ / 22));
      sides = 0;
    }
    if (op === "pause") assert.deepEqual(args, [200]);
  }
  assert.equal(frame, 110);
  assert.equal(result.filter(e => e.op === "pause").length, frame);
  assert.equal(result.at(-1).op, "showturtle");
});

test("the rectangle from tutorial lesson 5 uses PARAMS without colons", () => {
  const side = n => [{op: "forward", args: [n]}, {op: "left", args: [90]}];
  assert.deepEqual(events(`
    to rectangle
    params [ x y ]
    repeat 2 [forward :x left 90 forward :y left 90]
    end
    rectangle 20 10
  `), [...side(20), ...side(10), ...side(20), ...side(10)]);
});

test("tutorial lesson 8 recurses and takes the empty final branch", () => {
  const result = events(`
    to spiral
    params [length]
    fd :length
    right 90
    ifelse (:length>1) [spiral (:length-2)] []
    end
    home
    cs
    spiral 50
  `);
  assert.deepEqual(result.slice(0, 2), [{op: "home", args: []}, {op: "clearscreen", args: []}]);
  assert.deepEqual(result.filter(e => e.op === "forward").map(e => e.args[0]),
    Array.from({length: 26}, (_, i) => 50 - i * 2));
});

test("arithmetic follows original operator order, Java int overflow and truncation", () => {
  assert.deepEqual(values(`
    show 12/2*3 show 12-2+3 show (12-2)+3 show -7/3
    show 360/7 show 2147483647+1 show 65536*65536 show 5*(5+2)
  `), ["2", "7", "13", "-2", "51", "-2147483648", "0", "35"]);
  assert.deepEqual(values(`
    make x 2 make y 3
    show ((:x<:y)*(:y=3)) show ~(:x<:y) show (1=2)+(2>1)
    ifelse -1 [fd 99] [unknown] while 0 [unknown]
  `), ["1", "0", "1", 99]);
});

test("procedures share variables and bind parameters left to right like successive make commands", () => {
  assert.deepEqual(values(`
    make x 10
    call 8 :x+2
    to call params [x y] fd :y end
    show :x show :y show :missing
    while :x>0 [make x :x-3] show :x
  `), [10, "8", "10", "0", "-1"]);
  assert.deepEqual(values("show :x"), ["0"]);
});

test("comments, Windows line endings, run, bare lists, colors and aliases", () => {
  assert.deepEqual(events("RUN [SETPC 8 12 16 PU 'ignore ]\r\n[BK 9 RT 30 LT 5]] PD HT ST"), [
    {op: "setpencolor", args: [8, 12, 16]}, {op: "penup", args: []},
    {op: "back", args: [9]}, {op: "right", args: [30]}, {op: "left", args: [5]},
    {op: "pendown", args: []}, {op: "hideturtle", args: []}, {op: "showturtle", args: []},
  ]);
});

test("write keeps literal text, punctuation and letter case", () => {
  assert.deepEqual(events("write (1996 Java Cup) write (It's rLogo!) make year 1996 write (:year+1)"), [
    {op: "write", args: ["1996 Java Cup"]}, {op: "write", args: ["It's rLogo!"]},
    {op: "write", args: ["1997"]},
  ]);
});

test("dump output reloads as a program and help accepts short names", () => {
  const [dump] = values("to edge fd :distance end make distance 8 dump");
  assert.deepEqual(events(dump + "\nedge"), [{op: "forward", args: [8]}]);
  assert.match(values("? fd")[0], /forward/);
  assert.match(values("help topics")[0], /params/);
  assert.match(values("help\nto my-tutorial\nhelp end\nend\nmy-tutorial")[1], /finishes/);
});

test("invalid programs give a source line and a useful reason", () => {
  for (const [source, line, reason] of [
    ["fd", 1, /argument/],
    ["home\nrepeat 4 [\nfd 10", 2, /Missing \]/],
    ["home\n]", 2, /Unexpected \]/],
    ["home\nshow (3+4", 2, /Missing \)/],
    ["make :x 5", 1, /name/],
    ["to fd bk 2 end", 1, /redefine/],
    ["\nto foo fd 2", 2, /Missing end/],
    ["fd 2.5", 1, /expression/],
    ["show 10/0", 1, /zero/],
    ["setbc -1 8 8", 1, /RGB/],
    ["pause -2", 1, /nonnegative/],
    ["to foo\nrepeat 2 [\nxyz]\nend\nfoo", 3, /xyz/],
  ]) {
    assert.throws(() => events(source), {name: "SyntaxError", line, message: reason});
  }
});

test("a caller can interrupt even a silent loop or unbounded recursion", () => {
  for (const source of ["while 1 []", "while 1 [make x :x+1]", "to recur recur end recur"]) {
    const program = run(source);
    assert.deepEqual(program.next().value, {op: "tick", args: []});
    assert.equal(program.return().done, true);
  }
});

test("the classroom polygon example preserves integer division", () => {
  assert.deepEqual(values("show (6*(360/6)) show (7*(360/7))"), ["360","357"]);
});
