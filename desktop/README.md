# Run the original rLogo in a desktop window

Use a graphical **Java 8** runtime. If you have the built JAR, run
`java -jar rLogo-original.jar` in its directory. This opens the interactive
applet in an AWT window without a browser or plug-in. The window hosts the
original code, including its 1990s event handling and interpreter thread.

Click the command box, type the following line and press **Enter**. The
button below the box also submits a command.

```text
home cs repeat 20 [ repeat 4 [forward 20 right 90] right 18]
```

For a full program, type `batch`, press **Enter**, paste the contents of
[Growing Flower](../archive/site/demo6.logo) and click **Finished**.
Use the **Break!** button to interrupt a loop. Typing `break` instead
stops the original interpreter thread and requires restarting the window.
Use `dump` and copy the text to save definitions before closing.

The [tutorial](../archive/site/rLogo.html) and
[programmer's reference](../archive/site/rLogoReference.html) explain
the language. Enter their examples in the desktop window.

## Build from the repository root

Use JDK 8 on your path for all three commands. Tested with Temurin
8u514. Warnings about deprecated APIs and unchecked operations are expected.
The build compiles all 17 Java sources and the window host. It does not
load the archived runtime ZIP.

```sh
mkdir -p desktop/build/classes
javac -d desktop/build/classes archive/site/*.java desktop/RLogoDesktop.java
jar cfe desktop/build/rLogo-original.jar RLogoDesktop -C desktop/build/classes . LICENSE
java -jar desktop/build/rLogo-original.jar
```

## Smoke test on Linux

The test uses Xvfb and xauth to open an isolated display. It drives the
original Forward and Right actions, enters the Lesson 2 square, then loads
the tutorial's parameterized rectangle through the batch editor. It checks
the headings, rendered pixels and numeric output.

```sh
mkdir -p desktop/build/test
javac -cp desktop/build/rLogo-original.jar -d desktop/build/test desktop/SmokeTest.java
xvfb-run -a -s "-screen 0 1280x1024x24" java -cp desktop/build/rLogo-original.jar:desktop/build/test SmokeTest
```
