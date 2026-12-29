package com.itpaul.skyrush;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.AchievementsClient;
import com.google.android.gms.games.GamesSignInClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Eigene Brücke zwischen Spiel und Android: Google Play Spiele (Erfolge) und Links skyrush://event/…
 * Gegenstück im Spiel: www/gamecenter.js · iPhone: ios/App/App/SkyNative.swift
 * Ohne Projekt-Nummer (strings.xml: game_services_project_id) bleibt alles aus.
 */
@CapacitorPlugin(name = "SkyNative")
public class SkyNativePlugin extends Plugin {

    private static final int RC_ACHIEVEMENTS = 9101;
    private boolean ready = false;
    private String pendingLink = null;

    @Override
    public void load() {
        ready = !getContext().getString(R.string.game_services_project_id).trim().isEmpty();
        if (ready) {
            PlayGamesSdk.initialize(getContext().getApplicationContext());   // meldet Spieler mit Play-Spiele-Konto von selbst an
        }
        takeIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (takeIntent(intent)) notifyListeners("link", new JSObject());
    }

    private boolean takeIntent(Intent intent) {
        Uri uri = intent == null ? null : intent.getData();
        if (uri == null || !"skyrush".equalsIgnoreCase(uri.getScheme()) || !"event".equalsIgnoreCase(uri.getHost())) return false;
        pendingLink = uri.toString();
        return true;
    }

    private GamesSignInClient signIn() { return PlayGames.getGamesSignInClient(getActivity()); }

    private AchievementsClient achievements() { return PlayGames.getAchievementsClient(getActivity()); }

    private JSObject status(boolean auth) {
        JSObject o = new JSObject();
        o.put("available", ready);
        o.put("auth", auth);
        return o;
    }

    @PluginMethod
    public void gcStatus(PluginCall call) {
        if (!ready) { call.resolve(status(false)); return; }
        signIn().isAuthenticated().addOnCompleteListener(t -> call.resolve(status(t.isSuccessful() && t.getResult().isAuthenticated())));
    }

    @PluginMethod
    public void gcShow(PluginCall call) {
        if (!ready) { shown(call, false); return; }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            if (t.isSuccessful() && t.getResult().isAuthenticated()) { open(call); return; }
            signIn().signIn().addOnCompleteListener(s -> {
                boolean ok = s.isSuccessful() && s.getResult().isAuthenticated();
                notifyListeners("gcAuth", status(ok));
                if (ok) open(call); else shown(call, false);
            });
        });
    }

    private void open(PluginCall call) {
        achievements().getAchievementsIntent()
            .addOnSuccessListener(intent -> {
                getActivity().startActivityForResult(intent, RC_ACHIEVEMENTS);
                shown(call, true);
            })
            .addOnFailureListener(e -> shown(call, false));
    }

    private void shown(PluginCall call, boolean ok) {
        JSObject o = new JSObject();
        o.put("shown", ok);
        call.resolve(o);
    }

    // list: [{ id, pct }] – jeder Erfolg hat bei Google 100 Schritte; Google behält immer den höchsten Stand
    @PluginMethod
    public void gcReport(PluginCall call) {
        JSArray list = call.getArray("list");
        if (!ready || list == null) { call.reject("not available"); return; }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            if (!t.isSuccessful() || !t.getResult().isAuthenticated()) { call.reject("not authenticated"); return; }
            try {
                for (int i = 0; i < list.length(); i++) {
                    JSONObject o = list.getJSONObject(i);
                    int steps = Math.min(100, o.getInt("pct"));
                    if (steps > 0) achievements().setSteps(o.getString("id"), steps);
                }
                call.resolve();
            } catch (JSONException e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void takeLink(PluginCall call) {
        JSObject o = new JSObject();
        o.put("url", pendingLink == null ? "" : pendingLink);
        pendingLink = null;
        call.resolve(o);
    }
}
