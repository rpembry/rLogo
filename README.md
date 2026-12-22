# rLogo

**[Play with the turtle at its original address](https://www.embry.com/rLogo/)** · [Read the story](https://randallembry.substack.com/p/toy-computers-and-a-turtle) · [Download either edition](https://github.com/rpembry/rLogo/releases/latest)

Randall P. Embry wrote rLogo as a Java applet in 1996. The point was to let you start with a drawing and end up with a program. This restoration preserves that experience as a piece of web history. Choose a current Logo environment for serious use.

Try **New**, **Forward** twice, then **Right** nine times. The command box records two lines.

```text
forward 20
right 90
```

Change the program to `repeat 4 [forward 20 right 90]` and press **Run**. Save it as a plain-text `.logo` file. Use **SVG** to keep the drawing.

## Two ways to run rLogo

* **Browser.** Download [rLogo.html](rLogo.html) and open it locally, or play online. All seven original example programs run in a new JavaScript interpreter. The first five loop until you press **Break**. The [language guide](LANGUAGE.md) covers commands, procedures, arithmetic and differences from the applet.
* **Original Java.** The [desktop launcher](desktop/README.md) hosts the recovered applet in its own window. The JAR in the release was built from the archived sources with a Java 8 JDK. The original controls, interpreter and graphics panel are unchanged.

![Growing Flower running in the recovered Java interface](desktop/flower.png)

## What survived

The [Wayback Machine](https://web.archive.org/web/20041026012309id_/http://embry.epcs.com/rLogo/) preserved the homepage, [tutorial](archive/site/rLogo.html), [programmer’s reference](archive/site/rLogoReference.html), the [source index](archive/site/source.html), all 17 Java files listed there, seven demos and a downloadable runtime. The [manifest](archive/site/sources.csv) records the exact capture used for each file, its original address, byte count and SHA-256. The captures span multiple dates. Some historical links are no longer live.

The [runtime ZIP](archive/site/runtime.zip) contains 24 entries dated March 31, 1996, including a tiny program that teaches the turtle to draw a box. It was distributed to embed programs in web pages. Its recovery does not establish what was in the Java Cup submission.

[Iwona Arcimowicz’s thesis](https://users.pja.edu.pl/~mtrzaska/Files/PraceMagisterskie/130711-Arcimowicz.pdf#page=9) records the interface and a rectangle procedure. [Pavel Boytchev’s Logo Tree](https://pavel.it.fmi.uni-sofia.bg/logotree/pdf/LogoTree.pdf#page=11) lists rLogo as entry 236, inspired by TI Logo II. [AdaLogo](https://pavel.it.fmi.uni-sofia.bg/logotree/pdf/LogoTree.pdf#page=1) and [Logo3D](https://pavel.it.fmi.uni-sofia.bg/logotree/pdf/LogoTree.pdf#page=7) both cite rLogo as an influence.

## Rebuild

Edit the browser sources in `web/`. From the repository root, use Python 3.10+ and Node.js 20+.

```sh
python3 build.py
node --test test/engine.test.js
```

The build verifies the 41 archived files and checks the ZIP before embedding the example programs, screenshot, styles, scripts and license in a standalone HTML file. Keep the generated page in sync with its sources. [Java build and test instructions](desktop/README.md) are separate.

## License

Randall P. Embry releases rLogo under the [MIT License](LICENSE). The [historical homepage](archive/site/index.html) described the original source as public domain and suggested the GPL for additions. The original notice is preserved. The archived GNU license document retains its own copying terms. Linked works belong to their respective authors.
