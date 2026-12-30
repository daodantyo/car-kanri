import com.android.apksig.ApkSigner;

import javax.swing.*;
import java.awt.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.security.*;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.*;
import java.util.List;
import java.util.jar.*;
import java.util.regex.*;
import java.util.zip.*;

/**
 * Google Play に出すファイル（この中に入っている app.aab）に、このパソコンにある「前にアプリを出したときの鍵」で、署名を付ける道具。
 * インターネットには、つながない。鍵とパスワードは、画面にも、ファイルにも、出さない。
 */
public class Kagi {
    static final String OUT = "MuslimJapan-2.0-GooglePlay.aab", TITLE = "Muslim Japan に鍵をかける";
    static final class Key { byte[] store; String info = "", where; PrivateKey key; List<X509Certificate> chain = new ArrayList<>(); }
    static class Stop extends Exception { Stop(String m) { super(m); } }

    public static void main(String[] a) throws Exception {
        if (a.length == 3 && a[0].equals("--cli")) {          // 試験用（画面なし）: --cli 鍵をさがす場所 出す場所
            try { Key k = find(Collections.singletonList(Paths.get(a[1])), null); System.out.println("FOUND " + k.where); sign(k, Paths.get(a[2])); System.out.println("OK"); }
            catch (Stop e) { System.out.println("STOP " + e.getMessage()); System.exit(3); }
            return;
        }
        try { UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName()); } catch (Exception ignored) { }
        Font f = new Font(Font.DIALOG, Font.PLAIN, 20);
        for (String s : new String[]{"OptionPane.messageFont", "OptionPane.buttonFont", "PasswordField.font", "Label.font", "ProgressBar.font"}) UIManager.put(s, f);
        JFrame w = new JFrame(TITLE);
        w.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        w.setAlwaysOnTop(true);                               // ほかの窓の後ろに、かくれないように
        w.setIconImage(new java.awt.image.BufferedImage(16, 16, java.awt.image.BufferedImage.TYPE_INT_RGB));
        try {
            Path here = here();
            if (JOptionPane.showConfirmDialog(w, "これから、このパソコンの中で「前にアプリを出したときの鍵」をさがして、\n新しいアプリのファイルに、鍵をかけます。\n\n・鍵とパスワードは、どこにも送りません。\n・まだ、公開はされません。\n\nはじめますか？", TITLE, JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE) != JOptionPane.OK_OPTION) System.exit(0);
            JLabel l = new JLabel("　鍵をさがしています。1分ほど、お待ちください…　"); l.setBorder(BorderFactory.createEmptyBorder(40, 30, 40, 30));
            w.add(l); w.pack(); w.setLocationRelativeTo(null); w.setVisible(true);
            Path home = Paths.get(System.getProperty("user.home"));
            List<Path> at = new ArrayList<>(Arrays.asList(here, home.resolve("Downloads"), home.resolve("Desktop"), home.resolve("Documents")));
            try (DirectoryStream<Path> d = Files.newDirectoryStream(home, "OneDrive*")) { for (Path p : d) at.add(p); } catch (IOException ignored) { }
            final Key[] got = new Key[1]; final Exception[] bad = new Exception[1];
            Thread t = new Thread(() -> { try { got[0] = find(at, w); } catch (Exception e) { bad[0] = e; } }); t.start(); t.join();
            if (bad[0] instanceof Stop && ((Stop) bad[0]).getMessage().startsWith("NOTFOUND")) {
                JOptionPane.showMessageDialog(w, "鍵が、自動では見つかりませんでした。\n\nつぎの画面で、「Car Manager - Google Play package」のフォルダーを選んで、\n「開く」を押してください。", TITLE, JOptionPane.INFORMATION_MESSAGE);
                JFileChooser c = new JFileChooser(home.toFile()); c.setFileSelectionMode(JFileChooser.FILES_AND_DIRECTORIES); c.setDialogTitle("Car Manager - Google Play package のフォルダーを選ぶ");
                if (c.showOpenDialog(w) != JFileChooser.APPROVE_OPTION) throw new Stop("フォルダーが選ばれなかったので、止めました。");
                got[0] = find(Collections.singletonList(c.getSelectedFile().toPath()), w);
            } else if (bad[0] != null) throw bad[0];
            Path out = here.resolve(OUT);
            sign(got[0], out);
            JOptionPane.showMessageDialog(w, "できました！\n\nこのファイルを、Google Play に出します：\n" + OUT + "\n\n場所：この道具と同じ所（" + out.getParent().getFileName() + "）\n\nこの画面の写真を、チャットに送ってください。", TITLE, JOptionPane.INFORMATION_MESSAGE);
            try { Desktop.getDesktop().open(out.getParent().toFile()); } catch (Exception ignored) { }
        } catch (Stop e) {
            JOptionPane.showMessageDialog(w, (e.getMessage().startsWith("NOTFOUND") ? "そのフォルダーの中に、鍵が見つかりませんでした。" : e.getMessage()) + "\n\nこの画面の写真を、チャットに送ってください。", TITLE, JOptionPane.WARNING_MESSAGE);
        } catch (Throwable e) {                               // 中身（パスワードなど）が文に入らないように、種類だけ出す
            JOptionPane.showMessageDialog(w, "うまくいきませんでした（" + e.getClass().getSimpleName() + "）。\n\nこの画面の写真を、チャットに送ってください。", TITLE, JOptionPane.ERROR_MESSAGE);
        }
        System.exit(0);
    }

    static Path here() throws Exception { Path p = Paths.get(Kagi.class.getProtectionDomain().getCodeSource().getLocation().toURI()); return (Files.isDirectory(p) ? p : p.getParent()).toAbsolutePath(); }

    static byte[] all(InputStream in) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n); return o.toByteArray(); }
    static String text(String name) throws IOException { try (InputStream i = Kagi.class.getResourceAsStream(name)) { return new String(all(i), StandardCharsets.UTF_8); } }

    /** 鍵のファイルをさがす。フォルダーのままでも、zip のままでもよい。いまのアプリの鍵（しるしが合うもの）だけを使う。 */
    static Key find(List<Path> at, final JFrame w) throws Exception {
        final List<Key> cs = new ArrayList<>(); final Set<Path> seen = new HashSet<>();
        for (final Path root : at) {
            if (!Files.exists(root)) continue;
            Files.walkFileTree(root, EnumSet.noneOf(FileVisitOption.class), 7, new SimpleFileVisitor<Path>() {
                @Override public FileVisitResult preVisitDirectory(Path d, BasicFileAttributes b) { String n = String.valueOf(d.getFileName()); return n.equals("node_modules") || n.equals(".git") || n.equals("AppData") || !seen.add(d.toAbsolutePath()) ? FileVisitResult.SKIP_SUBTREE : FileVisitResult.CONTINUE; }
                @Override public FileVisitResult visitFile(Path f, BasicFileAttributes b) {
                    String n = f.getFileName().toString().toLowerCase(Locale.ROOT);
                    try {
                        if (isKey(n) && b.size() < 1000000) { Key k = new Key(); k.store = Files.readAllBytes(f); k.where = f.toString(); k.info = near(f.getParent()); cs.add(k); }
                        else if (n.endsWith(".zip") && b.size() < 200000000 && (n.contains("google play") || n.contains("package") || n.contains("car") || n.contains("muslim"))) zip(f, cs);
                    } catch (Exception ignored) { }
                    return FileVisitResult.CONTINUE;
                }
                @Override public FileVisitResult visitFileFailed(Path f, IOException e) { return FileVisitResult.CONTINUE; }
            });
        }
        if (cs.isEmpty()) throw new Stop("NOTFOUND");
        Set<String> ok = new HashSet<>(Arrays.asList(text("/shirushi.txt").trim().split("\\s+")));
        boolean opened = false;
        for (Key k : cs) { if (open(k, first(k.info, "key\\s*store\\s*password"), first(k.info, "key\\s*password"))) { opened = true; if (ok.contains(sha(k.chain.get(0)))) return k; } }
        if (w != null) for (Key k : cs) {
            if (k.key != null) continue;
            JPasswordField p = new JPasswordField(24);
            if (JOptionPane.showConfirmDialog(w, new Object[]{"鍵のファイルが見つかりました。\n" + k.where + "\n\nこの鍵のパスワードを、入れてください（チャットには、書かないでください）。", p}, TITLE, JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE) != JOptionPane.OK_OPTION) continue;
            String pw = new String(p.getPassword());
            if (open(k, pw, pw)) { opened = true; if (ok.contains(sha(k.chain.get(0)))) return k; }
        }
        throw new Stop(opened ? "見つかった鍵は、いまの「Car Manager」の鍵と、ちがうものでした。\nまちがった鍵では出せないので、止めました。" : "鍵のファイルはありましたが、開けませんでした（パスワードが合いません）。");
    }
    static boolean isKey(String n) { return n.endsWith(".keystore") || n.endsWith(".jks"); }

    static String near(Path d) throws IOException {
        StringBuilder s = new StringBuilder();
        try (DirectoryStream<Path> l = Files.newDirectoryStream(d, "*.txt")) { for (Path p : l) if (Files.size(p) < 100000) s.append(new String(Files.readAllBytes(p), StandardCharsets.UTF_8)).append('\n'); }
        return s.toString();
    }
    static void zip(Path f, List<Key> cs) throws IOException {
        try (ZipFile z = new ZipFile(f.toFile())) {
            StringBuilder s = new StringBuilder(); List<Key> my = new ArrayList<>();
            for (Enumeration<? extends ZipEntry> e = z.entries(); e.hasMoreElements(); ) {
                ZipEntry x = e.nextElement(); String n = x.getName().toLowerCase(Locale.ROOT); if (x.isDirectory() || x.getSize() > 1000000) continue;
                if (isKey(n)) { Key k = new Key(); k.store = all(z.getInputStream(x)); k.where = f + " の中"; my.add(k); }
                else if (n.endsWith(".txt")) s.append(new String(all(z.getInputStream(x)), StandardCharsets.UTF_8)).append('\n');
            }
            for (Key k : my) { k.info = s.toString(); cs.add(k); }
        }
    }
    static String first(String info, String name) { Matcher m = Pattern.compile("(?im)^\\W*" + name + "\\s*[:=][ \\t]*(.+?)[ \\t]*$").matcher(info.replace("\r", "")); return m.find() ? m.group(1) : null; }

    static boolean open(Key k, String store, String key) {
        if (store == null) return false;
        for (String type : new String[]{"JKS", "PKCS12"}) try {
            KeyStore s = KeyStore.getInstance(type); s.load(new ByteArrayInputStream(k.store), store.toCharArray());
            for (String al : Collections.list(s.aliases())) for (String p : new String[]{key, store}) {
                if (p == null || !s.isKeyEntry(al)) continue;
                try {
                    PrivateKey pk = (PrivateKey) s.getKey(al, p.toCharArray()); if (pk == null) continue;
                    k.chain.clear(); for (Certificate c : s.getCertificateChain(al)) k.chain.add((X509Certificate) c);
                    k.key = pk; return true;
                } catch (GeneralSecurityException ignored) { }
            }
        } catch (Exception ignored) { }
        return false;
    }
    static String sha(X509Certificate c) throws Exception { StringBuilder s = new StringBuilder(); for (byte b : MessageDigest.getInstance("SHA-256").digest(c.getEncoded())) s.append(s.length() > 0 ? ":" : "").append(String.format("%02X", b)); return s.toString(); }

    static void sign(Key k, Path out) throws Exception {
        Path in = Files.createTempFile("app", ".aab"), tmp = Files.createTempFile("app", ".signed");
        try {
            try (InputStream i = Kagi.class.getResourceAsStream("/app.aab")) { Files.copy(i, in, StandardCopyOption.REPLACE_EXISTING); }
            ApkSigner.SignerConfig c = new ApkSigner.SignerConfig.Builder("UPLOAD", k.key, k.chain).build();
            new ApkSigner.Builder(Collections.singletonList(c)).setInputApk(in.toFile()).setOutputApk(tmp.toFile()).setMinSdkVersion(24)
                    .setV1SigningEnabled(true).setV2SigningEnabled(false).setV3SigningEnabled(false).setV4SigningEnabled(false).setCreatedBy("Muslim Japan").build().sign();
            check(tmp, k.chain.get(0));
            Files.copy(tmp, out, StandardCopyOption.REPLACE_EXISTING);
        } finally { Files.deleteIfExists(in); Files.deleteIfExists(tmp); }
    }
    /** できたファイルの、すべての中身に、この鍵の署名が付いているかを、もう一度見る。 */
    static void check(Path f, X509Certificate want) throws Exception {
        int n = 0;
        try (JarFile j = new JarFile(f.toFile(), true)) {
            for (Enumeration<JarEntry> e = j.entries(); e.hasMoreElements(); ) {
                JarEntry x = e.nextElement(); if (x.isDirectory() || x.getName().startsWith("META-INF/")) continue;
                all(j.getInputStream(x)); Certificate[] c = x.getCertificates();
                if (c == null || !c[0].equals(want)) throw new Stop("署名のたしかめで、合わないところがありました。");
                n++;
            }
        }
        if (n < 10) throw new Stop("ファイルの中身が、足りません。");
    }
}
