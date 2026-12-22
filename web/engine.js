// rLogo batch interpreter. The application owns drawing, timing and interruption.
(() => {
  "use strict";

  const aliases = new Map(Object.entries({
    fd: "forward", bk: "back", rt: "right", lt: "left",
    pu: "penup", pd: "pendown", ht: "hideturtle", st: "showturtle",
    cs: "clearscreen", setpc: "setpencolor", setbc: "setbackcolor", "?": "help",
  }));
  const help = new Map(Object.entries({
    forward: "forward 20 moves 20 units in the current direction.",
    back: "back 20 moves 20 units backward.",
    right: "right 90 turns clockwise by 90 degrees.",
    left: "left 90 turns counterclockwise by 90 degrees.",
    penup: "penup stops the turtle drawing as it moves.",
    pendown: "pendown resumes drawing.",
    hideturtle: "hideturtle hides the triangle.",
    showturtle: "showturtle brings back the triangle.",
    clearscreen: "clearscreen erases the drawing and keeps the turtle in place.",
    home: "home centers the turtle facing right.",
    setpencolor: "setpencolor 255 0 0 draws in red. Use RGB values from 0 to 255.",
    setbackcolor: "setbackcolor 0 0 0 gives a black background.",
    repeat: "repeat 4 [fd 30 rt 90] draws a square.",
    while: "while (:x>0) [fd :x make x :x-1] loops until x reaches zero.",
    ifelse: "ifelse (:x>0) [fd :x] [home] chooses between two lists.",
    run: "run [fd 30 rt 90] executes a list.",
    make: "make x 30 sets x. Read it with :x.",
    show: "show (3*4) prints 12 in the command output.",
    write: "write (Hello world) puts text at the turtle.",
    to: "to box\nrepeat 4 [fd 30 rt 90]\nend\nbox",
    params: "to box\nparams [size]\nrepeat 4 [fd :size rt 90]\nend\nbox 30",
    end: "end finishes a procedure definition.",
    manual: "manual defers screen updates until paint or auto.",
    paint: "paint shows the drawing so far.",
    auto: "auto refreshes the screen and resumes automatic updates.",
    pause: "pause 1000 waits one second.",
    batch: "The editor already accepts a whole program. Paste your commands and run them.",
    dump: "dump prints the current variables and procedures.",
    help: "Try help forward for a command or help topics for a list.",
    tutorial: "Try forward 20 and right 90. Next, try help tutorial2.",
    tutorial2: "Try repeat 4 [forward 20 right 90]. Next, try help tutorial3.",
    tutorial3: "Try repeat 20 [repeat 4 [forward 20 right 90] right 18].",
  }));
  const canonical = name => aliases.get(name) || name;

  function fail(token, message) {
    const error = new SyntaxError(`Line ${token.line}: ${message}`);
    error.line = token.line;
    throw error;
  }

  // Keep a parenthesized expression (or a message with spaces) in one word.
  // Square brackets build lists once, even when the same list runs many times.
  function scan(source) {
    const root = {items: []};
    const lists = [root];
    let i = 0, line = 1;
    while (i < source.length) {
      const ch = source[i];
      const items = lists.at(-1).items;
      const token = {line, start: i};
      if (/\s/.test(ch)) {
        if (ch === "\n") line++;
        i++;
      } else if (ch === "'") {
        while (i < source.length && source[i] !== "\n") i++;
      } else if (ch === "[") {
        token.items = [];
        items.push(token);
        lists.push(token);
        i++;
      } else if (ch === "]") {
        if (lists.length === 1) fail(token, "Unexpected ].");
        lists.pop();
        i++;
      } else {
        let depth = 0;
        while (i < source.length) {
          const c = source[i];
          if (!depth && (/\s/.test(c) || "'[]".includes(c))) break;
          if (c === "(") depth++;
          if (c === ")") depth--;
          if (depth < 0) fail(token, "Unexpected ).");
          if (c === "\n") line++;
          i++;
        }
        if (depth) fail(token, "Missing ).");
        token.text = source.slice(token.start, i);
        token.key = token.text.toLowerCase();
        items.push(token);
      }
    }
    if (lists.length > 1) fail(lists.at(-1), "Missing ].");
    return root.items;
  }

  function variableName(token, parent) {
    if (!token?.key || /[\s:()~*/+<>=-]/.test(token.key)) {
      fail(token || parent, `Expected a name after ${parent.text}.`);
    }
    return token.key;
  }

  // The applet's batch loader registers procedures before running the commands.
  function load(source) {
    const tokens = scan(source);
    const procedures = new Map(), commands = [];
    // A keyword requested with "help to" or "help end" is just a topic.
    function keyword(i, name) {
      if (tokens[i]?.key !== name) return false;
      const previous = tokens[i - 1];
      return previous?.line !== tokens[i].line || canonical(previous.key) !== "help";
    }
    for (let i = 0; i < tokens.length; i++) {
      const start = tokens[i];
      if (!keyword(i, "to")) {
        commands.push(start);
        continue;
      }
      const name = tokens[++i]?.key;
      if (!name || /[\s():]/.test(name)) fail(start, "Expected a procedure name after to.");
      if (help.has(canonical(name))) fail(start, `Cannot redefine ${name}.`);
      let params = [];
      if (tokens[i + 1]?.key === "params") {
        const header = tokens[++i];
        const list = tokens[++i];
        if (!list?.items) fail(header, "Expected params [names].");
        params = list.items.map(t => variableName(t, header));
      }
      const body = [];
      while (++i < tokens.length && !keyword(i, "end")) {
        if (keyword(i, "to")) fail(start, `Missing end for ${name}.`);
        body.push(tokens[i]);
      }
      if (!tokens[i]) fail(start, `Missing end for ${name}.`);
      const definition = source.slice(start.start, tokens[i].start + tokens[i].text.length);
      procedures.set(name, {params, body, definition});
    }
    return {procedures, commands};
  }

  // In the Java Expression class, * binds tighter than / and + tighter than -.
  // Use signed 32-bit arithmetic and truncate division toward zero as Java did.
  const precedence = "=<>-+/*";
  function number(token, vars) {
    const parts = token.key.match(/:[^\s:~*/+<>=()-]+|\d+|\S/g) || [];
    let i = 0;
    function parse(min = 0) {
      const part = parts[i++];
      let value;
      if (part === "(") {
        value = parse();
        if (parts[i++] !== ")") fail(token, "Expected ).");
      } else if (part === "-" && parts[i] === "2147483648") {
        i++;
        value = -2147483648;
      } else if (part === "-" || part === "~") {
        const arg = parse(precedence.length);
        value = part === "-" ? -arg | 0 : Number(!arg);
      } else if (part?.startsWith(":") && part.length > 1) {
        value = vars.get(part.slice(1)) ?? 0;
      } else if (part && /^\d+$/.test(part) && Number(part) <= 2147483647) {
        value = Number(part) | 0;
      } else {
        fail(token, `Expected an integer expression, got “${token.text}”.`);
      }
      while (i < parts.length && precedence.indexOf(parts[i]) >= min) {
        const op = parts[i++];
        const rhs = parse(precedence.indexOf(op) + 1);
        switch (op) {
          case "*": value = Math.imul(value, rhs); break;
          case "/":
            if (!rhs) fail(token, "Division by zero.");
            value = (value / rhs) | 0;
            break;
          case "+": value = (value + rhs) | 0; break;
          case "-": value = (value - rhs) | 0; break;
          case ">": value = Number(value > rhs); break;
          case "<": value = Number(value < rhs); break;
          case "=": value = Number(value === rhs); break;
        }
      }
      return value;
    }
    const result = parse();
    if (i !== parts.length) fail(token, `Invalid expression “${token.text}”.`);
    return result;
  }

  function message(token, vars) {
    const text = token.text;
    // "write (1996 Java Cup)" is a label, but "write (:year+1)" is a value.
    const syntax = text.replace(/:[^\s:~*/+<>=()-]+/g, "0");
    if (/\d/.test(syntax) && /^[\d\s~*/+<>=()-]+$/.test(syntax)) return String(number(token, vars));
    return text.startsWith("(") && text.endsWith(")") ? text.slice(1, -1) : text;
  }

  function* run(source) {
    const {procedures, commands} = load(source.replace(/\r\n?/g, "\n"));
    const vars = new Map();
    // Explicit frames allow deep recursion and give the UI a chance to stop
    // programs that never draw anything, including while 1 [].
    const stack = [];
    function enter(items, count = 1, condition = null) {
      if (count <= 0 || (condition && !number(condition, vars))) return;
      const caller = stack.at(-1);
      if (caller && caller.i === caller.items.length && caller.count === 1 && !caller.condition) {
        stack.pop();
      }
      stack.push({items, i: 0, count, condition});
    }
    enter(commands);
    let steps = 0;
    while (stack.length) {
      if (++steps % 512 === 0) yield {op: "tick", args: []};
      const frame = stack.at(-1);
      const {items, condition} = frame;
      if (frame.i === items.length) {
        if (condition ? number(condition, vars) : --frame.count > 0) frame.i = 0;
        else stack.pop();
        continue;
      }
      const command = items[frame.i++];
      if (command.items) {
        enter(command.items);
        continue;
      }
      const op = canonical(command.key);
      function take(list = false) {
        const arg = items[frame.i++];
        if (!arg || !!arg.items !== list) {
          fail(command, `${op} needs ${list ? "a [list]" : "an argument"}.`);
        }
        return arg;
      }
      const integer = () => number(take(), vars);
      const block = () => take(true).items;
      const show = text => ({op: "show", args: [text]});
      switch (op) {
        case "forward": case "back": case "right": case "left": case "pause": {
          const value = integer();
          if (op === "pause" && value < 0) fail(command, "Pause needs a nonnegative duration.");
          yield {op, args: [value]};
          break;
        }
        case "setpencolor": case "setbackcolor": {
          const args = [integer(), integer(), integer()];
          if (args.some(n => n < 0 || n > 255)) fail(command, "RGB values must be 0 to 255.");
          yield {op, args};
          break;
        }
        case "home": case "clearscreen": case "penup": case "pendown":
        case "showturtle": case "hideturtle": case "auto": case "manual": case "paint":
          yield {op, args: []};
          break;
        case "show": case "write":
          yield {op, args: [message(take(), vars)]};
          break;
        case "make": vars.set(variableName(take(), command), integer()); break;
        case "run": enter(block()); break;
        case "repeat": {
          const count = integer();
          enter(block(), count);
          break;
        }
        case "while": {
          const test = take();
          enter(block(), 1, test);
          break;
        }
        case "ifelse": {
          const test = integer(), yes = block(), no = block();
          enter(test ? yes : no);
          break;
        }
        case "dump": {
          const values = Array.from(vars, ([name, n]) => `make ${name} ${n}`);
          const definitions = Array.from(procedures.values(), p => p.definition);
          yield show([...values, ...definitions].join("\n") || "Nothing to dump.");
          break;
        }
        case "batch": yield show(help.get("batch")); break;
        case "help": {
          const topic = items[frame.i]?.line === command.line ? canonical(take().key) : "help";
          yield show(topic === "topics" ? [...help.keys()].join(" ") :
            help.get(topic) || help.get("help"));
          break;
        }
        case "end": break;
        case "params": fail(command, "Place params [names] directly after a procedure name."); break;
        default: {
          const proc = procedures.get(op);
          if (!proc) fail(command, `I don't know how to ${command.text}.`);
          // Like successive make commands in the Java interpreter, parameters
          // are assigned left to right in the one shared variable table.
          for (const name of proc.params) vars.set(name, integer());
          enter(proc.body);
        }
      }
    }
  }

  globalThis.RLogo = {run};
  if (typeof module !== "undefined" && module.exports) module.exports = globalThis.RLogo;
})();
