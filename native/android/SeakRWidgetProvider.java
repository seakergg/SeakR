package hu.seak.seakr;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

public class SeakRWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        for (int id : appWidgetIds) updateWidget(context, manager, id);
    }

    private PendingIntent moduleIntent(Context context, String route, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(Intent.ACTION_VIEW);
        intent.setData(Uri.parse("hu.seak.seakr://widget?route=" + route));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, requestCode, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void updateWidget(Context context, AppWidgetManager manager, int id) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.seakr_widget);
        views.setOnClickPendingIntent(R.id.seakr_widget_root, moduleIntent(context, "home", 7300 + id));
        views.setOnClickPendingIntent(R.id.seakr_widget_open, moduleIntent(context, "home", 7400 + id));
        views.setOnClickPendingIntent(R.id.seakr_widget_chat, moduleIntent(context, "chat", 7500 + id));
        views.setOnClickPendingIntent(R.id.seakr_widget_ai, moduleIntent(context, "ai", 7600 + id));
        views.setOnClickPendingIntent(R.id.seakr_widget_games, moduleIntent(context, "games", 7700 + id));
        manager.updateAppWidget(id, views);
    }

    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, SeakRWidgetProvider.class));
        new SeakRWidgetProvider().onUpdate(context, manager, ids);
    }
}
