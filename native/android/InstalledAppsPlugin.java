package hu.seak.seakr.plugins;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.ActivityInfo;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@CapacitorPlugin(name = "InstalledApps")
public class InstalledAppsPlugin extends Plugin {
    @PluginMethod
    public void list(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            Intent launcher = new Intent(Intent.ACTION_MAIN, null);
            launcher.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> matches = pm.queryIntentActivities(launcher, 0);
            Map<String, JSObject> unique = new LinkedHashMap<>();
            String ownPackage = getContext().getPackageName();
            for (ResolveInfo info : matches) {
                ActivityInfo activity = info.activityInfo;
                if (activity == null || activity.packageName == null || ownPackage.equals(activity.packageName)) continue;
                String packageName = activity.packageName;
                if (unique.containsKey(packageName)) continue;
                CharSequence label = info.loadLabel(pm);
                JSObject row = new JSObject();
                row.put("name", label == null ? packageName : label.toString());
                row.put("packageName", packageName);
                unique.put(packageName, row);
            }
            List<JSObject> rows = new ArrayList<>(unique.values());
            Collections.sort(rows, new Comparator<JSObject>() {
                @Override public int compare(JSObject a, JSObject b) {
                    return String.valueOf(a.optString("name", "")).compareToIgnoreCase(String.valueOf(b.optString("name", "")));
                }
            });
            JSArray apps = new JSArray();
            for (JSObject row : rows) apps.put(row);
            JSObject result = new JSObject();
            result.put("apps", apps);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Installed app list is unavailable", e);
        }
    }

    @PluginMethod
    public void launch(PluginCall call) {
        String packageName = call.getString("packageName");
        if (packageName == null || !packageName.matches("[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+")) {
            call.reject("Invalid application package name");
            return;
        }
        try {
            Intent intent = getContext().getPackageManager().getLaunchIntentForPackage(packageName);
            if (intent == null) {
                call.reject("Application is not installed or cannot be launched");
                return;
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (getActivity() != null && getActivity().isInMultiWindowMode()) {
                intent.addFlags(Intent.FLAG_ACTIVITY_LAUNCH_ADJACENT | Intent.FLAG_ACTIVITY_MULTIPLE_TASK);
            }
            getContext().startActivity(intent);
            JSObject result = new JSObject();
            result.put("completed", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not launch application", e);
        }
    }
}