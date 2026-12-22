package logo.lang;

//This is the super-class for LogoVar & LogoSub.
//It pairs a name (string) and an object.

public class Pair {
   String name;
   Object value;

   public Pair(String n, Object o) {
      setName(n);
      setObject(o);
   }

   public void setName(String n) {
      name=n;
   }

   public void setObject(Object o) {
      value=o;
   }

   public String getName() {
      return name;
   }

   public Object getObject() {
      return value;
   }

}