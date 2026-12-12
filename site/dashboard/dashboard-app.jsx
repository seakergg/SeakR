import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";

const modules = (window.SeakRModules?.list("dashboard") || window.SEAKR_MODULES || []).filter((item) => item.id !== "dashboard");
const escapeText = (value) => String(value ?? "");
const normalize = (value) => escapeText(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("hu").trim();
const readArray = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const moduleHref = (item) => window.SeakRModules?.href(item) || new URL(item.href, location.href).href;
const moduleIcon = (item) => window.SeakRModules?.iconHref(item) || new URL(item.icon, location.href).href;

const ModuleCard = React.memo(function ModuleCard({ item, favorite, onRemember, onToggleFavorite }) {
  return <div className="module-card-row">
    <a className="module" href={moduleHref(item)} data-module={item.id} onClick={() => onRemember(item.id)}>
      <svg aria-hidden="true"><use href={moduleIcon(item)} /></svg>
      <span><strong>{item.name}</strong><small>{item.description}</small></span>
      <i className={"module-status " + (item.status === "foundation" ? "foundation" : "")}
        title={item.status === "foundation" ? "Alapozás" : "Elérhető"} />
    </a>
    <button type="button" className="fav-toggle" data-favorite={item.id}
      aria-label={(favorite ? "Eltávolítás a kedvencekből: " : "Kedvencekhez adás: ") + item.name}
      aria-pressed={favorite} onClick={() => onToggleFavorite(item.id)}>{favorite ? "★" : "☆"}</button>
  </div>;
});

function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const clock = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(clock);
  }, []);

  const hour = now.getHours();
  const focus = hour < 11
    ? ["Indíts energikusan", "Nyiss meg egy jegyzetet, vagy tervezz egy rövid munkafolyamatot."]
    : hour < 17
      ? ["Tarts lendületet", "A Workspace és a Chat segít átadni az aktuális feladatot vagy gondolatot."]
      : ["Zárj szép lejtőn", "Tekintsd át a napot, majd ments el egy receptet vagy egy kisebb projekttételt."];

  return <>
    {createPortal(focus[0], document.getElementById("focusTitle"))}
    {createPortal(focus[1], document.getElementById("focusText"))}
    {createPortal(now.toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" }), document.getElementById("liveTime"))}
    {createPortal(now.toLocaleDateString("hu-HU", { weekday: "long", month: "short", day: "numeric" }), document.getElementById("liveDate"))}
  </>;
}

function DashboardApp() {
  const [query, setQuery] = useState("");
  const [recentIds, setRecentIds] = useState(() => readArray("seakr-recent-modules"));
  const [activity, setActivity] = useState(() => window.SeakRCore?.getActivity?.() || readArray("seakr-core-activity-v1"));
  const [favorites, setFavorites] = useState(() => readArray("seakr-dashboard-favorites-v1"));
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const paletteInput = useRef(null);

  const filtered = useMemo(() => {
    const needle = normalize(query);
    if (!needle) return modules;
    return (window.SeakRModules?.search(query, "dashboard") || modules.filter((item) =>
      normalize([item.id, item.name, item.category, item.description, ...(item.keywords || [])].join(" ")).includes(needle)
    ));
  }, [query]);

  const paletteItems = useMemo(() => {
    const needle = normalize(paletteQuery);
    return modules.filter((item) => normalize([
      item.id, item.name, item.category, item.description, ...(item.keywords || [])
    ].join(" ")).includes(needle)).slice(0, 10);
  }, [paletteQuery]);

  const remember = useCallback((id) => {
    const next = [id, ...readArray("seakr-recent-modules").filter((entry) => entry !== id)].slice(0, 5);
    try { localStorage.setItem("seakr-recent-modules", JSON.stringify(next)); } catch {}
    setRecentIds(next);
  }, []);

  const toggleFavorite = useCallback((id) => {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((entry) => entry !== id) : [id, ...current];
      try { localStorage.setItem("seakr-dashboard-favorites-v1", JSON.stringify(next)); } catch {}
      window.dispatchEvent(new Event("seakr:favorites-changed"));
      return next;
    });
  }, []);

  const refreshActivity = useCallback(() => setActivity(window.SeakRCore?.getActivity?.() || readArray("seakr-core-activity-v1")), []);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === "seakr-recent-modules") setRecentIds(readArray("seakr-recent-modules"));
      if (event.key === "seakr-core-activity-v1") refreshActivity();
      if (event.key === "seakr-dashboard-favorites-v1") setFavorites(readArray("seakr-dashboard-favorites-v1"));
    };
    const onActivity = () => refreshActivity();
    const onFavorites = () => setFavorites(readArray("seakr-dashboard-favorites-v1"));
    const palette = document.getElementById("commandPalette");
    const onPaletteClick = (event) => { if (event.target === palette) setPaletteOpen(false); };
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (event.key === "Escape" && paletteOpen) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("seakr:activity", onActivity);
    window.addEventListener("seakr:activity-read", onActivity);
    window.addEventListener("seakr:activity-cleared", onActivity);
    document.addEventListener("keydown", onKey);
    window.addEventListener("seakr:favorites-changed", onFavorites);
    palette?.addEventListener("click", onPaletteClick);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("seakr:activity", onActivity);
      window.removeEventListener("seakr:activity-read", onActivity);
      window.removeEventListener("seakr:activity-cleared", onActivity);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("seakr:favorites-changed", onFavorites);
      palette?.removeEventListener("click", onPaletteClick);
    };
  }, [paletteOpen, refreshActivity]);

  useEffect(() => {
    if (!paletteOpen) return;
    setPaletteQuery("");
    setActiveIndex(0);
    requestAnimationFrame(() => paletteInput.current?.focus());
  }, [paletteOpen]);

  useEffect(() => setActiveIndex(0), [paletteQuery]);

  useEffect(() => {
    const palette = document.getElementById("commandPalette");
    if (!palette) return;
    palette.classList.toggle("open", paletteOpen);
    palette.setAttribute("aria-hidden", String(!paletteOpen));
    const noResults = document.getElementById("noResults");
    if (noResults) noResults.hidden = filtered.length > 0;
    if (!paletteOpen) document.getElementById("moduleSearch")?.focus({ preventScroll: true });
  }, [paletteOpen, filtered.length]);

  useEffect(() => {
    if (!paletteOpen) return;
    document.querySelectorAll("#commandList .command-item")[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, paletteOpen]);

  const choose = (item) => {
    if (!item) return;
    remember(item.id);
    location.href = moduleHref(item);
  };

  const recent = recentIds.map((id) => modules.find((item) => item.id === id)).filter(Boolean);
  const liveCount = modules.filter((item) => item.status === "live").length;
  return <>
    <label className="search">
      <input id="moduleSearch" type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape" && query) setQuery(""); }}
        placeholder="Modul vagy feladat keresése…" autoComplete="off" aria-label="Keresés a SeakR moduljai között" />
      <kbd>Ctrl K</kbd>
    </label>

    {createPortal(recent.length ? recent.map((item) =>
      <a className="chip" href={moduleHref(item)} key={item.id} onClick={() => remember(item.id)}>{item.name}</a>
    ) : <span className="empty">A használt moduljaid itt jelennek meg.</span>, document.getElementById("recentModules"))}

    {createPortal(filtered.map((item) =>
      <ModuleCard key={item.id} item={item} favorite={favorites.includes(item.id)}
        onRemember={remember} onToggleFavorite={toggleFavorite} />
    ), document.getElementById("moduleGrid"))}
    {createPortal(<div className="empty" hidden={filtered.length > 0}>Nincs találat. Próbálj másik keresőkifejezést.</div>, document.getElementById("noResults"))}

    {createPortal(<div className="command-box">
      <input ref={paletteInput} id="commandSearch" type="search" placeholder="Mit szeretnél tenni?"
        value={paletteQuery} onChange={(event) => setPaletteQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") { event.preventDefault(); setActiveIndex((index) => Math.min(paletteItems.length - 1, index + 1)); }
          else if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((index) => Math.max(0, index - 1)); }
          else if (event.key === "Enter") { event.preventDefault(); choose(paletteItems[activeIndex]); }
        }} />
      <div className="command-list" id="commandList">
        {paletteItems.length ? paletteItems.map((item, index) =>
          <button className={"command-item " + (index === activeIndex ? "active" : "")} type="button" key={item.id}
            onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(item)}>
            <svg aria-hidden="true"><use href={moduleIcon(item)} /></svg>
            <span><strong>{item.name}</strong><small>{item.description}</small></span>
          </button>
        ) : <div className="command-empty">Nincs ilyen modul vagy feladat.</div>}
      </div>
    </div>, document.getElementById("commandPalette"))}

    <LiveClock />
    {createPortal(liveCount + " modul", document.getElementById("liveModuleCount"))}
    {createPortal(activity.length ? activity.length + " esemény" : "Még üres", document.getElementById("activityCount"))}
  </>;
}

const mount = document.getElementById("dashboardReactRoot");
if (mount) createRoot(mount).render(<DashboardApp />);
