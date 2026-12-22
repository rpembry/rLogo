import java.awt.BorderLayout;
import java.awt.Button;
import java.awt.Color;
import java.awt.Event;
import java.awt.EventQueue;
import java.awt.Graphics;
import java.awt.TextArea;
import java.awt.image.BufferedImage;
import java.util.concurrent.FutureTask;
import java.util.function.BooleanSupplier;

/** Exercises the applet, its command queue and the painted turtle panel. */
public final class SmokeTest {
    private static rLogo app;
    private static TextArea input;
    private static Button submit;

    public static void main(String[] args) {
        try {
            EventQueue.invokeAndWait(() -> {
                app = RLogoDesktop.open();
                BorderLayout layout = (BorderLayout) app.commandBox.getLayout();
                input = (TextArea) layout.getLayoutComponent(BorderLayout.CENTER);
                submit = (Button) layout.getLayoutComponent(BorderLayout.SOUTH);
                press(app.forwardButton);
                press(app.rightButton);
                enter("show 7*6");
            });
            await(() -> input.getText().contains("> 42"), "arithmetic");
            EventQueue.invokeAndWait(() -> {
                check(app.tg.getTheta() == 10, "Right button");
                BufferedImage first = render();
                check(ink(first, 5, 0) && !ink(first, 11, 0), "Forward button");
                enter("home cs repeat 4 [forward 20 right 90] ht show 4*20");
            });
            await(() -> input.getText().contains("> 80"), "square perimeter");
            EventQueue.invokeAndWait(() -> {
                check(app.tg.getTheta() == 360, "four right turns");
                BufferedImage box = render();
                for (int n = 0; n <= 20; n++) {
                    check(ink(box, n, 0) && ink(box, n, 20)
                            && ink(box, 0, n) && ink(box, 20, n), "square at " + n);
                }
                check(!ink(box, 10, 10), "empty centre");
                enter("batch");
            });
            await(() -> submit.getLabel().equals("Finished"), "batch editor");
            EventQueue.invokeAndWait(() -> enter("to rectangle\nparams [ x y ]\n"
                    + "repeat 2 [forward :x left 90 forward :y left 90]\nend\n"
                    + "home\ncs\nrectangle 20 10\nshow 2*(20+10)"));
            await(() -> input.getText().contains("> 60"), "rectangle perimeter");
            EventQueue.invokeAndWait(() -> {
                check(app.tg.getTheta() == -360, "four left turns");
                BufferedImage box = render();
                check(ink(box, 10, -10) && ink(box, 20, -5)
                        && ink(box, 0, -5) && ink(box, 10, 0), "rectangle");
                check(!ink(box, 10, -5) && !ink(box, 10, 20), "clear screen");
            });
            System.out.println("PASS: Forward, Right, command box, Lesson 2 square and batch rectangle");
            System.exit(0);
        } catch (Throwable failure) {
            failure.printStackTrace();
            System.exit(1);
        }
    }

    private static void press(Button button) {
        app.action(new Event(button, Event.ACTION_EVENT, button.getLabel()), button.getLabel());
    }

    private static void enter(String line) {
        input.append(line);
        input.setCaretPosition(input.getText().length());
        app.commandBox.handleEvent(new Event(submit, Event.ACTION_EVENT, submit.getLabel()));
    }

    // The applet polls its own command queue. Wait for a result, not a fixed delay.
    private static void await(BooleanSupplier condition, String label) throws Exception {
        long deadline = System.nanoTime() + 5_000_000_000L;
        while (System.nanoTime() < deadline) {
            FutureTask<Boolean> result = new FutureTask<>(condition::getAsBoolean);
            EventQueue.invokeAndWait(result);
            if (result.get()) return;
            Thread.sleep(20);
        }
        throw new AssertionError("Timed out waiting for " + label);
    }

    private static BufferedImage render() {
        BufferedImage image = new BufferedImage(app.tg.getWidth(), app.tg.getHeight(),
                BufferedImage.TYPE_INT_RGB);
        Graphics graphics = image.getGraphics();
        app.tg.update(graphics);
        graphics.dispose();
        return image;
    }

    private static boolean ink(BufferedImage image, int x, int y) {
        return image.getRGB(image.getWidth() / 2 + x, image.getHeight() / 2 + y)
                == Color.BLACK.getRGB();
    }

    private static void check(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
