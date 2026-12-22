package logo.lang;

import java.util.Vector;
import logo.lang.LogoSub;

public class SubTable extends Association {

   public LogoSub findSub(String subName) {
      return (LogoSub)super.lookup(subName);
   }
   public void setValue(String subName, String value) {
      super.setObject(new LogoSub(subName,value));
   }
   public String getValue(String subName) {
      return (String)super.getObject(subName);
   }
   public LogoSub First() {
      return (LogoSub)super.getFirst();
   }
   public LogoSub Next() {
      return (LogoSub)super.getNext();
   }
}