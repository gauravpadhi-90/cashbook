package com.tashicreation.jobcard;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;

// Makes the two kinds of notification: a loud ringing call (alarm sound, plays even on silent)
// and a short note that sounds once.
public class App extends Application {
    static final String RING = "ring_v1";
    static final String NOTE = "note_v1";

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationManager nm = getSystemService(NotificationManager.class);
        Uri alarm = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (alarm == null) alarm = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        NotificationChannel ring = new NotificationChannel(RING, getString(R.string.ring_channel), NotificationManager.IMPORTANCE_HIGH);
        ring.setSound(alarm, new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        ring.enableVibration(true);
        ring.setVibrationPattern(new long[]{0, 800, 400, 800, 400, 800});
        ring.setBypassDnd(true);
        ring.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ring);
        NotificationChannel note = new NotificationChannel(NOTE, getString(R.string.note_channel), NotificationManager.IMPORTANCE_HIGH);
        note.enableVibration(true);
        nm.createNotificationChannel(note);
    }
}
