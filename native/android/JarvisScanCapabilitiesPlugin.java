package hu.seak.seakr.plugins;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import com.google.ar.core.ArCoreApk;
import com.google.ar.core.Config;
import com.google.ar.core.Session;

@CapacitorPlugin(
    name = "JarvisScanCapabilities",
    permissions = { @Permission(alias = "camera", strings = { Manifest.permission.CAMERA }) }
)
public class JarvisScanCapabilitiesPlugin extends Plugin {
    @PluginMethod
    public void getCapabilities(PluginCall call) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "cameraPermissionCallback");
            return;
        }
        inspectArCore(call);
    }

    @PermissionCallback
    private void cameraPermissionCallback(PluginCall call) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            inspectArCore(call);
        } else {
            resolveFallback(call, "camera_permission_denied");
        }
    }

    private void inspectArCore(PluginCall call) {
        try {
            ArCoreApk.getInstance().checkAvailabilityAsync(getContext(), availability -> {
                boolean supported = availability != null && availability.isSupported();
                boolean installed = availability == ArCoreApk.Availability.SUPPORTED_INSTALLED;
                boolean depth = false;
                String reason = supported ? (installed ? "checking_depth" : "arcore_install_required") : "arcore_unsupported";
                if (installed) {
                    Session session = null;
                    try {
                        session = new Session(getContext());
                        depth = session.isDepthModeSupported(Config.DepthMode.AUTOMATIC);
                        reason = depth ? "depth_api_available" : "depth_api_unsupported";
                    } catch (Exception ignored) {
                        reason = "arcore_session_unavailable";
                    } finally {
                        if (session != null) session.close();
                    }
                }
                JSObject result = new JSObject();
                result.put("platform", "android");
                result.put("manufacturer", Build.MANUFACTURER);
                result.put("model", Build.MODEL);
                result.put("arCoreSupported", supported);
                result.put("arCoreInstalled", installed);
                result.put("depthApiSupported", depth);
                result.put("lidarSupported", false);
                result.put("reason", reason);
                call.resolve(result);
            });
        } catch (Exception error) {
            resolveFallback(call, "arcore_check_failed");
        }
    }

    private void resolveFallback(PluginCall call, String reason) {
        JSObject result = new JSObject();
        result.put("platform", "android");
        result.put("manufacturer", Build.MANUFACTURER);
        result.put("model", Build.MODEL);
        result.put("arCoreSupported", false);
        result.put("arCoreInstalled", false);
        result.put("depthApiSupported", false);
        result.put("lidarSupported", false);
        result.put("reason", reason);
        call.resolve(result);
    }
}
