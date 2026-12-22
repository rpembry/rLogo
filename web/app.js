(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const code = $("code"), plot = $("plot"), marks = $("marks"), cursor = $("cursor");
  const home = document.querySelector('[data-action="home"]');
  const controls = [...document.querySelectorAll("[data-action]"), $("color")];
  const examples = $("examples");
  const first = [
    "to ring", "  params [size]", "  repeat 18 [",
    "    repeat 4 [fd :size rt 90]", "    rt 20", "  ]", "end", "",
    "setpc 32 75 195", "ring 96", "setpc 234 74 26", "ring 53",
    "setpc 0 0 0"
  ].join("\n");
  const starters = {
    "Turning squares": first,
    "Six and seven sides": [
      "' Six sides on the left", "ht pu bk 92 lt 90 fd 47 rt 90 pd", "setpc 32 75 195",
      "repeat 6 [fd 51 rt 360/6]", "", "' Seven sides on the right", "home pu fd 45 lt 90 fd 57 rt 90 pd",
      "setpc 234 74 26", "repeat 7 [fd 55 rt 360/7]", "show (6*(360/6))", "show (7*(360/7))"
    ].join("\n"),
    "Square": "repeat 4 [forward 80 right 90]",
    "Rectangle": "to rectangle\nparams [x y]\nrepeat 2 [forward :x left 90 forward :y left 90]\nend\n\nrectangle 120 60",
    "Spiral": "make side 6\nrepeat 64 [\n  fd :side rt 91\n  make side :side+3\n]",
  };
  for (const [label, items] of [["Try a program", starters], ["1996 originals", demos]]) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const name in items) group.append(new Option(name, name));
    examples.append(group);
  }

  let state, program, waitId, lastButton, cleanSource, history = [], beforeEdit;
  let zoom = 1, grid = true;
  const xy = n => Math.round(n * 1000) / 1000;
  const hex = rgb => "#" + rgb.map(x => x.toString(16).padStart(2, "0")).join("");
  function feedback(message, error = false) {
    $("feedback").textContent = message;
    $("feedback").classList.toggle("error", error);
  }
  function view() {
    const w = plot.clientWidth, h = plot.clientHeight;
    const scale = Math.min(w/310, h/310, 2.25) * zoom;
    if (!scale) return;
    plot.setAttribute("viewBox", [-w/2/scale, -h/2/scale, w/scale, h/scale].join(" "));
    $("zoom").textContent = Math.round(zoom * 100) + "%";
    $("less").disabled = zoom <= .25;
    $("more").disabled = zoom >= 4;
    const stage = $("stage");
    stage.style.backgroundImage = grid ? "radial-gradient(circle, #7a89a73e 1px, transparent 1.2px)" : "none";
    stage.style.backgroundSize = (scale * 20) + "px " + (scale * 20) + "px";
    stage.style.backgroundPosition = "center";
    $("grid").setAttribute("aria-pressed", String(grid));
  }
  function reset() {
    state = {x:0, y:0, heading:0, pen:true, visible:true, ink:"#000000", bg:"#ffffff",
      manual:false, atHome:false, count:0, clear:true, queue:[], output:[]};
    lastButton = null;
  }
  function paint() {
    if (state.clear) marks.replaceChildren();
    state.clear = false;
    for (const item of state.queue) {
      const shape = document.createElementNS(plot.namespaceURI, item.text === undefined ? "path" : "text");
      if (item.text === undefined) {
        shape.setAttribute("d", item.path);
        shape.setAttribute("fill", "none");
        shape.setAttribute("stroke", item.color);
      } else {
        shape.setAttribute("x", item.x);
        shape.setAttribute("y", item.y);
        shape.setAttribute("fill", item.color);
        shape.setAttribute("font-family", "sans-serif");
        shape.setAttribute("font-size", 12);
        shape.textContent = item.text;
      }
      marks.append(shape);
    }
    state.queue = [];
    const {x,y,heading,pen,visible,ink,bg,atHome,count} = state;
    $("stage").style.backgroundColor = bg;
    cursor.setAttribute("transform", "translate(" + xy(x) + " " + xy(y) + ") rotate(" + heading + ")");
    cursor.style.display = visible ? "" : "none";
    $("coords").textContent = "x " + xy(x) + "   y " + xy(y) + "   ∠ " + heading + "°";
    $("count").textContent = count + (count === 1 ? " line" : " lines");
    $("pen").textContent = pen ? "Pen down" : "Pen up";
    $("pen").dataset.action = pen ? "penup" : "pendown";
    $("turtle").textContent = visible ? "Hide turtle" : "Show turtle";
    $("turtle").dataset.action = visible ? "hideturtle" : "showturtle";
    $("color").value = ink;
    home.textContent = atHome ? "Clear" : "Home";
    home.dataset.action = atHome ? "cs" : "home";
  }
  function draw({op, args}) {
    const s = state, v = args[0];
    switch (op) {
      case "forward": case "back": {
        const distance = op === "forward" ? v : -v;
        const angle = Math.PI * s.heading / 180;
        const x = s.x + Math.cos(angle) * distance;
        const y = s.y + Math.sin(angle) * distance;
        if (s.pen) {
          let path = s.queue.at(-1);
          if (!path || !path.path || path.color !== s.ink || path.x !== s.x || path.y !== s.y) {
            path = {color:s.ink, path:"M" + xy(s.x) + " " + xy(s.y)};
            s.queue.push(path);
          }
          path.path += "L" + xy(x) + " " + xy(y);
          path.x=x; path.y=y;
          s.count++;
        }
        s.x=x; s.y=y; s.atHome=false;
        break;
      }
      case "left": case "right":
        s.heading = ((s.heading + (op === "left" ? -v : v)) % 360 + 360) % 360;
        s.atHome=false; break;
      case "home": s.x=s.y=s.heading=0; s.atHome=true; break;
      case "clearscreen": s.clear=true; s.queue=[]; s.count=0; s.atHome=false; break;
      case "penup": case "pendown": s.pen=op === "pendown"; break;
      case "showturtle": case "hideturtle": s.visible=op === "showturtle"; break;
      case "setpencolor": s.ink=hex(args); break;
      case "setbackcolor": s.bg=hex(args); break;
      case "manual": s.manual=true; break;
      case "auto": s.manual=false; paint(); break;
      case "paint": paint(); break;
      case "write": s.queue.push({text:v, x:s.x, y:s.y, color:s.ink}); break;
      case "show":
        s.output.push(v);
        if (s.output.length > 100) s.output.shift();
        break;
    }
  }
  function busy(on) {
    for (const el of controls) el.disabled=on;
    $("stop").disabled=!on;
    $("run").disabled=on;
  }
  function stop(message, error=false) {
    clearTimeout(waitId);
    program=null;
    busy(false);
    paint();
    if (message) feedback(message, error);
  }
  function advance() {
    const until = performance.now() + 9;
    try {
      do {
        const step = program.next();
        if (step.done) {
          cleanSource=code.value;
          stop(state.output.join("\n") || (state.count ? "Done. Edit a command and run it again." : "Ready to draw."));
          return;
        }
        const e = step.value;
        if (e.op === "pause") {
          if (!state.manual) paint();
          waitId=setTimeout(advance, e.args[0]);
          return;
        }
        draw(e);
      } while (performance.now() < until);
      if (!state.manual) paint();
      if (state.output.length) feedback(state.output.join("\n"));
      waitId=setTimeout(advance, 10);
    } catch (e) {
      stop(e.message, true);
      if (e.line) {
        const lines=code.value.split("\n");
        const pos=lines.slice(0,e.line-1).reduce((a,b) => a+b.length+1,0);
        code.focus();
        code.setSelectionRange(pos, pos+(lines[e.line-1] || "").length);
      }
    }
  }
  function run() {
    clearTimeout(waitId);
    cleanSource=null;
    reset();
    paint();
    program=RLogo.run(code.value);
    busy(true);
    feedback("Running… Press Break to stop.");
    advance();
  }

  function remember(previous) {
    if (history.at(-1) !== previous) history.push(previous);
    $("undo").disabled=false;
  }
  function numbering() {
    $("numbers").textContent=code.value.split("\n").map((_,i) => i+1).join("\n");
    $("numbers").scrollTop=code.scrollTop;
  }
  function replace(source, execute=true) {
    if (source !== code.value) remember(code.value);
    if (program) stop();
    code.value=source;
    code.scrollTop=0;
    code.scrollLeft=0;
    lastButton=null;
    numbering();
    if (execute) run();
    else {
      cleanSource=null;
      reset(); paint();
      feedback("Loaded. Press Run to draw.");
    }
  }
  // In the 1996 Command Box, another click extends the previous movement.
  function record(op) {
    if (program) return;
    if (cleanSource !== code.value) {
      feedback("Run your edited program first, or choose New to start drawing.", true);
      return;
    }
    const moving=["forward","back","right","left"].includes(op);
    const repeat=moving && lastButton?.op === op;
    const amount=repeat ? lastButton.amount+10 : 10;
    const source=repeat ? code.value.slice(0,code.value.lastIndexOf("\n")+1) :
      code.value + (code.value && !code.value.endsWith("\n") ? "\n" : "");
    remember(code.value);
    code.value=source + op + (moving ? " " + amount : "");
    cleanSource=code.value;
    lastButton={op, amount};
    numbering();
    code.scrollTop=code.scrollHeight;
    code.scrollLeft=0;
    $("numbers").scrollTop=code.scrollTop;
    for (const e of RLogo.run(op + (moving ? " 10" : ""))) draw(e);
    paint();
    feedback("Recorded  ·  " + code.value.split("\n").at(-1));
  }
  function download(name, content, type) {
    const a=document.createElement("a");
    a.download=name;
    a.href=URL.createObjectURL(new Blob([content],{type}));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  $("saveBtn").onclick=() => download("drawing.logo",code.value,"text/plain;charset=utf-8");
  $("exportBtn").onclick=() => {
    const svg=document.createElementNS(plot.namespaceURI,"svg");
    const box=marks.getBBox();
    const w=Math.max(1,box.width)+32, h=Math.max(1,box.height)+32;
    svg.setAttribute("viewBox",[box.x-16,box.y-16,w,h].join(" "));
    svg.setAttribute("width",w*3); svg.setAttribute("height",h*3);
    const paper=document.createElementNS(plot.namespaceURI,"rect");
    for (const [key,v] of Object.entries({x:box.x-16,y:box.y-16,width:w,height:h,fill:state.bg})) paper.setAttribute(key,v);
    svg.append(paper,marks.cloneNode(true));
    download("drawing.svg",new XMLSerializer().serializeToString(svg),"image/svg+xml");
  };
  $("openBtn").onclick=() => $("openFile").click();
  $("openFile").onchange=async e => {
    const file=e.target.files[0];
    if (!file) return;
    try { replace(await file.text(),false); }
    catch { feedback("Could not read that program.",true); }
    e.target.value="";
  };
  examples.onchange=() => {
    const name=examples.value;
    if (!name) return;
    examples.value="";
    replace(starters[name] ?? demos[name]);
  };
  $("guideBtn").onclick=() => $("guide").showModal();
  $("geometry").onclick=() => {
    zoom=1; view();
    replace(starters["Six and seven sides"]);
    plot.scrollIntoView({block:"center"});
  };
  $("run").onclick=run;
  $("stop").onclick=() => stop("Stopped. Edit and run again, or choose New.");
  $("fresh").onclick=() => { replace(""); zoom=1; view(); };
  $("undo").onclick=() => {
    if (history.length) {
      code.value=history.pop();
      $("undo").disabled=!history.length;
      numbering(); run();
    }
  };
  code.onbeforeinput=() => { beforeEdit=code.value; };
  code.oninput=() => {
    if (program) stop();
    if (beforeEdit !== undefined) remember(beforeEdit);
    lastButton=null;
    numbering();
    if (!code.value) run();
    else feedback("Edited. Press Run to redraw.");
  };
  code.onscroll=() => { $("numbers").scrollTop=code.scrollTop; };
  document.addEventListener("keydown", e => {
    if ($("guide").open) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {e.preventDefault(); run();}
    if (e.key === "Escape" && program) $("stop").click();
  });
  for (const el of document.querySelectorAll("[data-action]")) el.onclick=() => record(el.dataset.action);
  $("color").onchange=e => {
    const rgb=e.target.value.slice(1).match(/../g).map(x => parseInt(x,16));
    record("setpencolor " + rgb.join(" "));
    e.target.value=state.ink;
  };
  $("grid").onclick=() => { grid=!grid; view(); };
  $("less").onclick=() => { zoom/=2; view(); };
  $("more").onclick=() => { zoom*=2; view(); };
  $("zoom").onclick=() => { zoom=1; view(); };
  new ResizeObserver(view).observe(plot);
  code.value=first;
  numbering(); view(); run();
})();
