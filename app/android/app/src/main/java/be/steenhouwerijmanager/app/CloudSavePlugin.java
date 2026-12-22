package be.steenhouwerijmanager.app;

import android.util.AtomicFile;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Bewaart het spel in een bestand op het toestel. Android neemt dat bestand vanzelf mee in de
 * reservekopie van het Google-account (zie res/xml/backup_rules.xml), dus een aparte cloud is niet nodig.
 */
@CapacitorPlugin(name = "CloudSave")
public class CloudSavePlugin extends Plugin {

    private AtomicFile file() {
        return new AtomicFile(new File(getContext().getFilesDir(), "spel.json"));
    }

    @PluginMethod
    public synchronized void load(PluginCall call) {
        JSObject result = new JSObject();
        try {
            result.put("local", new String(file().readFully(), StandardCharsets.UTF_8));
        } catch (IOException e) {
            // nog geen spel bewaard
        }
        call.resolve(result);
    }

    @PluginMethod
    public synchronized void save(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.isEmpty()) {
            call.reject("Geen tekst");
            return;
        }
        AtomicFile file = file();
        FileOutputStream out = null;
        try {
            out = file.startWrite();
            out.write(text.getBytes(StandardCharsets.UTF_8));
            file.finishWrite(out);
            call.resolve();
        } catch (IOException e) {
            if (out != null) file.failWrite(out);
            call.reject("Bewaren mislukt", e);
        }
    }
}
