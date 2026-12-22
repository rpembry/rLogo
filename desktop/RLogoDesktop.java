import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

/** A Java 8 window for Randall Embry's original interactive applet. */
public final class RLogoDesktop {
    public static void main(String[] args) {
        EventQueue.invokeLater(RLogoDesktop::open);
    }

    static rLogo open() {
        Frame frame = new Frame("rLogo");
        rLogo app = new rLogo(); // The constructor starts the interpreter.
        frame.add(app);
        app.init();
        app.tg.setBackground(Color.WHITE);
        app.setPreferredSize(new Dimension(800, 640));
        frame.addWindowListener(new WindowAdapter() {
            @Override public void windowClosing(WindowEvent event) {
                frame.dispose();
                // The original interpreter runs a non-daemon loop indefinitely.
                System.exit(0);
            }
        });
        frame.pack();
        frame.setLocationRelativeTo(null);
        frame.setVisible(true);
        BorderLayout layout = (BorderLayout) app.commandBox.getLayout();
        layout.getLayoutComponent(BorderLayout.CENTER).requestFocusInWindow();
        return app;
    }
}
