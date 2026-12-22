# The rLogo browser edition

Choose **New**, press **Forward** twice, then **Right** nine times.
The turtle has moved 20 units and turned 90 degrees. The Command Box has
written the first two lines of your program.

```text
forward 20
right 90
```

Replace those lines with `repeat 4 [forward 20 right 90]` and press **Run**.
You have a square. Edit the length or angle and run it again.

## Teach the turtle a word

The original [tutorial](archive/site/rLogo.html) uses this rectangle to
introduce `params`. The first line gives the procedure a name. The next
names the two values it needs. Use a colon to read a value.

```text
to rectangle
  params [x y]
  repeat 2 [forward :x left 90 forward :y left 90]
end

rectangle 80 40
```

Replace the last line with these three lines. Each rectangle ends at its
starting point. Each turn changes where the next one will go.

```text
setpc 0 90 190
repeat 18 [rectangle 80 40 rt 20]
ht
```

## Command reference

Write commands in the same line or split them across lines. An apostrophe
starts a comment that continues to the end of the line. A pair of square
brackets holds a list of instructions. Lists can contain other lists.

| Example | Meaning |
| --- | --- |
| `forward 50`, `back 30` | Move along the current heading. Short forms are `fd` and `bk`. |
| `right 90`, `left 45` | Turn clockwise or counterclockwise in degrees. Short forms are `rt` and `lt`. |
| `home` | Return to the center facing right without drawing. |
| `clearscreen` or `cs` | Erase the drawing while keeping the turtle where it is. |
| `penup`, `pendown` | Stop or resume drawing. Short forms are `pu` and `pd`. |
| `hideturtle`, `showturtle` | Hide or show the triangle. Short forms are `ht` and `st`. |
| `setpencolor 255 0 0` | Draw in red. Use `setpc` for short. Each channel ranges from 0 to 255. |
| `setbackcolor 0 0 0` | Set a black background. Use `setbc` for short. |
| `write (Hello world)` | Place a label at the turtle's position. |
| `make length 40` | Set the variable named length. |
| `show :length` | Display its value in the command output. |
| `run [fd 20 rt 90]` | Execute the list once. |
| `repeat 4 [fd 20 rt 90]` | Execute the list four times. |
| `ifelse (:length>0) [fd :length] [home]` | Execute the first list for a true condition, otherwise the second. |
| `while (:length>0) [fd 5 make length :length-1]` | Recheck the condition before each pass. |
| `manual`, `paint`, `auto` | Defer screen updates, display a frame, or resume automatic updates. |
| `pause 1000` | Wait one second. The unit is milliseconds. |
| `help topics`, `? repeat` | List available topics or ask about one command. |
| `dump` | Show the current variables and procedures in reusable text form. |

## A shrinking spiral

A procedure can call itself. This version stops when its side is too short.
The empty list `[]` means there is nothing left to do.

```text
to spiral
  params [side]
  fd :side
  rt 90
  ifelse (:side>2) [spiral (:side-2)] []
end
spiral 100
```

## Reading an old program

* rLogo uses signed 32-bit integers. Division truncates toward zero.
  The [Java interpreter](archive/site/Interpreter.java) gives each operator
  its own priority. From highest to lowest the binary operators are
  `*`, `/`, `+`, `-`, `>`, `<`, `=`. For example, `show 12/2*3` prints
  2 and `show (12/2)*3` prints 18. Group expressions with parentheses,
  especially when using spaces.
* Comparisons give 1 for true and 0 for false. Any nonzero value counts as
  true in a condition. Use `~` for logical negation. With comparison results,
  `*` works as AND and `+` works as OR.
* Procedure parameters and variables share one table. A call assigns its
  parameters from left to right, like consecutive `make` commands. Their
  values remain available after the procedure returns. Unassigned variables
  read as zero.
* **Run** starts with a fresh table and loads the procedure definitions
  before executing the program. Write each complete `to … end` definition
  directly in the editor. The editor already works in the applet's batch
  mode. `batch` now displays a hint. **Save .logo** keeps the entire program,
  including the drawing instructions and comments.
* The first five [original examples](archive/site/) run continuously.
  Use **Break** to stop them. Growing Flower and Rolling Shapes finish by
  themselves.

The browser interpreter is a new implementation of the recovered
[programmer's reference](archive/site/rLogoReference.html) and Java sources.
It accepts mixed-case names consistently, preserves letter case in labels,
and reports syntax errors with a line number. The original interactive
editor dialogs and exact wording of help messages differ.

## Testing the interpreter

Run `node --test test/engine.test.js` from the repository root. The tests
use the archived programs directly. The interpreter has no runtime
dependencies. `RLogo.run(source)` returns a synchronous generator of
`{op, args}` events. The host application handles drawing and delays.
An occasional `tick` lets the host stop even a loop with no drawing commands.
