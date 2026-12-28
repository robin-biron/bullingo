import com.android.apksig.*;import java.io.*;import java.security.*;import java.security.cert.*;import java.util.*;
public class Sign{public static void main(String[] a)throws Exception{char[] pw=a[3].toCharArray();KeyStore k=KeyStore.getInstance("PKCS12");try(InputStream i=new FileInputStream(a[2])){k.load(i,pw);}
 ApkSigner.SignerConfig c=new ApkSigner.SignerConfig.Builder("tablee",(PrivateKey)k.getKey("tablee",pw),Collections.singletonList((X509Certificate)k.getCertificate("tablee"))).build();
 new ApkSigner.Builder(Collections.singletonList(c)).setInputApk(new File(a[0])).setOutputApk(new File(a[1])).setMinSdkVersion(26).setV1SigningEnabled(true).setV2SigningEnabled(true).build().sign();
 ApkVerifier.Result r=new ApkVerifier.Builder(new File(a[1])).build().verify();System.out.println("signature valide="+r.isVerified()+" v2="+r.isVerifiedUsingV2Scheme()+" erreurs="+r.getErrors());}}
