# Új SeakR-modul hozzáadása

A SeakR modulnavigációjának egyetlen forrása a `registry.js`. Új modulnál nem kell külön listákat módosítani a Dashboardban, a körmenüben, a Jarvisban vagy az Electron menüjében.

## 1. Készítsd el a modul oldalát

Hozd létre a céloldalt a `site/` alatt, például `site/notes/index.html`. A meglévő oldalakhoz hasonlóan töltsd be a közös navigációt:

```html
<script src="../modules/registry.js"></script>
<script src="../modules/runtime.js"></script>
<script src="../assets/module-transition.js"></script>
```

A `module-transition.js` régebbi oldalakon is képes betölteni a hiányzó regisztert és futtatókörnyezetet. A célcímeket mindig a `SeakRModules.href(module)` függvénnyel képezd, az ikonokat pedig a `SeakRModules.iconHref(module)` függvénnyel. Ezek a webes telepítési almappát és a desktop `file://` útvonalakat is helyesen kezelik. Ne építs modulhivatkozást kézzel a `location.href` alapján.

## 2. Egyetlen rekordot adj a `site/modules/registry.js` fájlhoz

```js
{
  id: 'notes',
  name: 'Jegyzetek',
  category: 'Produktivitás',
  description: 'Jegyzetek létrehozása és rendszerezése.',
  status: 'live',
  path: 'notes/index.html',
  iconId: 'notes',
  showInSwitcher: true,
  showInDashboard: true,
  showInJarvis: true,
  showInDirectory: true,
  fullscreen: false
}
```

A `path` mindig a `site/` mappához viszonyított útvonal. A `keywords` mezőben szóközzel elválasztott keresőkifejezéseket adhatsz meg; a közös `SeakRModules.search(query, surface)` ezeket ékezetfüggetlenül keresi a Dashboardon és a modulkatalógusban. Ha egy modul egy másik oldal egy konkrét nézetét nyitja meg, használj külön `hash` mezőt, például `hash: '#programmer'`. Így két modul ugyanazt a HTML-oldalt is használhatja, miközben külön célpontként jelennek meg.

## 3. Adj hozzá SVG-ikont

Az `iconId` értékéhez tartozzon `<symbol id="notes">` a `site/assets/icons.svg` fájlban. Az ikonokat minden modulindító automatikusan ebből a közös SVG-készletből használja.

## 4. Modulmegjelenítés

- `showInSwitcher`: felső modulválasztó / körmenü
- `showInDashboard`: Dashboard modulrács
- `showInJarvis`: Jarvis alkalmazásindító
- `showInDirectory`: teljes modulkatalógus
- `showInDesktop`: Electron menü és gyorsváltó; alapértelmezésben engedélyezett
- `fullscreen`: a desktop alkalmazás natív teljes képernyőre vált a modul megnyitásakor
- `status`: `live`, `foundation` vagy `disabled`

## 5. Automatikus ellenőrzés

A CI minden platform buildjén ellenőrzi az egyedi azonosítókat és útvonalakat, a létező céloldalakat, az SVG-ikonokat és a kötelező modulokat:

```bash
node scripts/check-module-registry.cjs
```

Ha az ellenőrzés hibát jelez, a build nem tekinthető érvényesnek.
