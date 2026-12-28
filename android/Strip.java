import org.objectweb.asm.*;import java.nio.file.*;
/** Retire l'attribut MethodParameters que javac 21 ajoute et que ce d8 ne sait pas lire. */
public class Strip{public static void main(String[] a)throws Exception{for(String f:a){Path p=Paths.get(f);ClassWriter w=new ClassWriter(0);
 new ClassReader(Files.readAllBytes(p)).accept(new ClassVisitor(Opcodes.ASM5,w){public MethodVisitor visitMethod(int x,String n,String d,String s,String[] e){return new MethodVisitor(Opcodes.ASM5,super.visitMethod(x,n,d,s,e)){public void visitParameter(String q,int y){}};}},0);Files.write(p,w.toByteArray());}}}
