package com.nfc.attendance;

import android.app.PendingIntent;
import android.content.Intent;
import android.content.IntentFilter;
import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.nfc.tech.IsoDep;
import android.nfc.tech.MifareClassic;
import android.nfc.tech.MifareUltralight;
import android.nfc.tech.Ndef;
import android.nfc.tech.NfcA;
import android.nfc.tech.NfcB;
import android.nfc.tech.NfcF;
import android.nfc.tech.NfcV;
import android.os.Bundle;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import org.json.JSONObject;
import java.io.IOException;
import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

public class MainActivity extends AppCompatActivity {
    private NfcAdapter nfcAdapter;
    private PendingIntent pendingIntent;
    private TextView statusText;
    private TextView lastTagText;
    private OkHttpClient httpClient;
    private static final String BACKEND_URL = "http://localhost:4000/api/logs";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        statusText = findViewById(R.id.statusText);
        lastTagText = findViewById(R.id.lastTagText);
        httpClient = new OkHttpClient();

        nfcAdapter = NfcAdapter.getDefaultAdapter(this);
        
        if (nfcAdapter == null) {
            statusText.setText("❌ NFC Not Available");
            Toast.makeText(this, "NFC not supported on this device", Toast.LENGTH_LONG).show();
            return;
        }

        if (!nfcAdapter.isEnabled()) {
            statusText.setText("⚠️ NFC Disabled - Please enable in Settings");
            Toast.makeText(this, "Please enable NFC in Settings", Toast.LENGTH_LONG).show();
        } else {
            statusText.setText("✅ NFC Ready - Tap a tag");
        }

        pendingIntent = PendingIntent.getActivity(
            this, 0,
            new Intent(this, getClass()).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_MUTABLE
        );

        handleIntent(getIntent());
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (nfcAdapter != null && nfcAdapter.isEnabled()) {
            nfcAdapter.enableForegroundDispatch(this, pendingIntent, null, null);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (nfcAdapter != null) {
            nfcAdapter.disableForegroundDispatch(this);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        String action = intent.getAction();
        if (NfcAdapter.ACTION_TAG_DISCOVERED.equals(action) ||
            NfcAdapter.ACTION_TECH_DISCOVERED.equals(action) ||
            NfcAdapter.ACTION_NDEF_DISCOVERED.equals(action)) {
            
            Tag tag = intent.getParcelableExtra(NfcAdapter.EXTRA_TAG);
            if (tag != null) {
                processTag(tag);
            }
        }
    }

    private void processTag(Tag tag) {
        byte[] id = tag.getId();
        String tagId = bytesToHex(id);
        String[] techList = tag.getTechList();
        String tech = techList.length > 0 ? techList[0].substring(techList[0].lastIndexOf('.') + 1) : "Unknown";

        runOnUiThread(() -> {
            statusText.setText("✅ Tag Detected!");
            lastTagText.setText("Tag ID: " + tagId + "\nTech: " + tech);
            Toast.makeText(this, "✅ Tag Detected: " + tagId, Toast.LENGTH_SHORT).show();
        });

        sendToBackend(tagId, tech);
    }

    private String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02X", b));
        }
        return sb.toString();
    }

    private void sendToBackend(String tagId, String tech) {
        try {
            JSONObject json = new JSONObject();
            json.put("tagId", tagId);
            json.put("tech", tech);
            json.put("deviceName", "OPPO CPH2569");
            
            JSONObject rawPayload = new JSONObject();
            rawPayload.put("source", "android-app");
            rawPayload.put("timestamp", System.currentTimeMillis());
            json.put("rawPayload", rawPayload);

            RequestBody body = RequestBody.create(
                json.toString(),
                MediaType.parse("application/json")
            );

            Request request = new Request.Builder()
                .url(BACKEND_URL)
                .post(body)
                .build();

            httpClient.newCall(request).enqueue(new Callback() {
                @Override
                public void onFailure(Call call, IOException e) {
                    runOnUiThread(() -> 
                        Toast.makeText(MainActivity.this, 
                            "❌ Failed to send: " + e.getMessage(), 
                            Toast.LENGTH_SHORT).show()
                    );
                }

                @Override
                public void onResponse(Call call, Response response) {
                    runOnUiThread(() -> {
                        if (response.isSuccessful()) {
                            Toast.makeText(MainActivity.this, 
                                "✅ Attendance Logged!", 
                                Toast.LENGTH_SHORT).show();
                        } else {
                            Toast.makeText(MainActivity.this, 
                                "⚠️ Server error: " + response.code(), 
                                Toast.LENGTH_SHORT).show();
                        }
                    });
                    response.close();
                }
            });
        } catch (Exception e) {
            e.printStackTrace();
            runOnUiThread(() -> 
                Toast.makeText(this, "Error: " + e.getMessage(), Toast.LENGTH_SHORT).show()
            );
        }
    }
}
