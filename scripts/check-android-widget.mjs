import fs from "node:fs";

const required = [
  ["native/android/SeakRWidgetProvider.java", ["seakr_widget_chat", "seakr_widget_ai", "seakr_widget_games", "hu.seak.seakr://widget?route="]],
  ["native/android/res/layout/seakr_widget.xml", ["@+id/seakr_widget_chat", "@+id/seakr_widget_ai", "@+id/seakr_widget_games"]],
  ["native/android/res/xml/seakr_widget_info.xml", ["android:initialLayout=\"@layout/seakr_widget\"", "android:widgetCategory=\"home_screen\""]],
  ["site/index.html", ["url.hostname==='widget'", "chat:'./chat/'", "ai:'./ai/'", "games:'./minigames/'"]],
  [".github/workflows/build-deploy.yml", ['android:host="widget"', "Install native SeakR home-screen widget"]]
];
for (const [path, snippets] of required) {
  const source = fs.readFileSync(path, "utf8");
  for (const snippet of snippets) {
    if (!source.includes(snippet)) throw new Error(`Android widget check failed: ${path} is missing ${snippet}`);
  }
}
console.log("Android widget shortcuts and deep-link wiring: PASS");
