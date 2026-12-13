package com.tashicreation.jobcard;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

// Messages from the Google script. kind "ring": rings again and again until the worker opens it;
// "stop": the repair is done (or he said he's coming), so the ringing ends; "note": sounds once.
public class RingService extends FirebaseMessagingService {
    static final String PREFS = "tashi";

    @Override
    public void onNewToken(String token) {
        getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("token", token).apply();
        MainActivity.sendToken(token);
    }

    @Override
    public void onMessageReceived(RemoteMessage msg) {
        Map<String, String> d = msg.getData();
        String kind = val(d, "kind");
        String id = val(d, "id");
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if ("stop".equals(kind)) {
            nm.cancel(id, 1);
            return;
        }
        boolean ring = "ring".equals(kind);
        Intent open = new Intent(this, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("page", val(d, "page"));
        PendingIntent pi = PendingIntent.getActivity(this, id.hashCode(), open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, ring ? App.RING : App.NOTE)
                .setSmallIcon(R.drawable.ic_bell)
                .setColor(0xFF7B1E3A)
                .setContentTitle(val(d, "title"))
                .setContentText(val(d, "body"))
                .setStyle(new NotificationCompat.BigTextStyle().bigText(val(d, "body")))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_MAX);
        if (ring) {
            b.setCategory(NotificationCompat.CATEGORY_ALARM)
                    .setFullScreenIntent(pi, true)
                    .setOngoing(true);
        }
        Notification n = b.build();
        if (ring) n.flags |= Notification.FLAG_INSISTENT; // the sound repeats until it is opened
        try {
            nm.notify(id, 1, n);
        } catch (SecurityException e) {
            // notifications are turned off for the app
        }
    }

    private static String val(Map<String, String> d, String k) {
        String v = d.get(k);
        return v == null ? "" : v;
    }
}
