package logo.lang;

public class LogoVar extends Pair {
  public LogoVar(String varName, int v) {
     super(varName,new Integer(v));
  }
  public int getValue() {
     return ((Integer) super.getObject()).intValue();
  }
  public void setValue(int v) {
    super.setObject(new Integer(v));
  }
}