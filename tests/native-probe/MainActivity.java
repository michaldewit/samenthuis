package nl.samenthuis.localprobe;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.util.AtomicFile;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static native byte[] command(String path, String request);
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private TextView title, status, receipt;
    private Button complete, undo;
    private JSONObject state;
    private File database;
    private SharedPreferences journal;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        int inset = (int)(24 * getResources().getDisplayMetrics().density);
        panel.setPadding(inset, inset * 3, inset, inset);
        title = new TextView(this);
        status = new TextView(this);
        receipt = new TextView(this);
        complete = new Button(this);
        undo = new Button(this);
        complete.setText("Afronden");
        undo.setText("Ongedaan maken");
        complete.setOnClickListener(v -> submit("done"));
        undo.setOnClickListener(v -> submit("undo"));
        for (android.view.View view : new android.view.View[]{title,status,receipt,complete,undo}) {
            panel.addView(view);
        }
        setContentView(panel);
        buttonState(false, false);
        database = new File(getFilesDir(), "household.db");
        journal = getSharedPreferences("probe", MODE_PRIVATE);
        io.execute(() -> {
            try {
                System.loadLibrary("stlocal");
                seed();
                String request = journal.getString("request", "");
                JSONObject reply = invoke(request);
                String confirmed = receiptText(reply);
                if (!request.isEmpty() && !confirmed.equals(journal.getString("receipt", ""))) {
                    throw new IOException("Ontvangstbewijs gewijzigd na herstart");
                }
                publish(reply, confirmed);
            } catch (Exception | LinkageError failure) {
                fail(failure);
            }
        });
    }

    private void seed() throws IOException {
        if (database.exists()) return;
        AtomicFile target = new AtomicFile(database);
        try (InputStream source = getAssets().open("household.db")) {
            FileOutputStream output = target.startWrite();
            try {
                byte[] buffer = new byte[8192];
                for (int length; (length = source.read(buffer)) != -1;) {
                    output.write(buffer, 0, length);
                }
                target.finishWrite(output);
            } catch (IOException failure) {
                target.failWrite(output);
                throw failure;
            }
        }
    }

    private JSONObject invoke(String request) throws Exception {
        byte[] bytes = command(database.getAbsolutePath(), request);
        if (bytes == null) throw new IOException("Brug gaf geen antwoord");
        JSONObject reply = new JSONObject(new String(bytes, StandardCharsets.UTF_8));
        String error = reply.getString("Error");
        if (!error.isEmpty()) throw new IOException(error);
        return reply;
    }

    private String receiptText(JSONObject reply) throws Exception {
        if (reply.isNull("Receipt")) return "";
        JSONObject result = reply.getJSONObject("Receipt");
        return "Ontvangstbewijs: " + result.getString("ID") + " / " + result.getInt("Rev");
    }

    private void submit(String kind) {
        buttonState(false, false);
        JSONObject selected = state;
        io.execute(() -> {
            try {
                JSONObject request = new JSONObject();
                request.put("ID", UUID.randomUUID().toString());
                request.put("Kind", kind);
                request.put("Epoch", selected.getString("Epoch"));
                request.put("Version", selected.getJSONObject("Task").getInt("Version"));
                JSONObject reply = invoke(request.toString());
                String confirmed = receiptText(reply);
                if (!journal.edit().putString("request", request.toString()).putString("receipt", confirmed).commit()) {
                    throw new IOException("Bewijs kon niet worden bewaard");
                }
                publish(reply, confirmed);
            } catch (Exception failure) {
                fail(failure);
            }
        });
    }

    private void publish(JSONObject reply, String confirmed) throws Exception {
        JSONObject snapshot = reply.getJSONObject("State");
        JSONObject task = snapshot.getJSONObject("Task");
        String taskTitle = task.getString("Title");
        String taskStatus = task.getString("Status");
        runOnUiThread(() -> {
            state = snapshot;
            title.setText(taskTitle);
            status.setText("Status: " + taskStatus);
            receipt.setText(confirmed);
            buttonState(taskStatus.equals("open"), taskStatus.equals("done"));
        });
    }

    private void buttonState(boolean canComplete, boolean canUndo) {
        complete.setEnabled(canComplete);
        undo.setEnabled(canUndo);
    }

    private void fail(Throwable failure) {
        android.util.Log.e("STLocalProbe", "Lokale taakproef", failure);
        runOnUiThread(() -> status.setText("Proef mislukt: " + failure.getMessage()));
    }

    @Override protected void onDestroy() {
        io.shutdown();
        super.onDestroy();
    }
}
