# OpenSubtitles.org Refreshed

Böngészős userscript, amely a klasszikus **OpenSubtitles.org** megszokott színvilágát és működését viszi tovább, néhány nézetet pedig modernebbé és áttekinthetőbbé tesz. A magyar felülethez készült és archivált magyar oldalakon teszteltük.

[![Telepítés](https://img.shields.io/badge/Telep%C3%ADt%C3%A9s-userscript-34713c?style=for-the-badge)](https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js)

## A legfontosabb újdonságok

- **Poszteres főoldal és találati lista.** Az új feliratok kártyákon jelennek meg, a találatoknál pedig IMDb-poszterek segítik a tájékozódást. Sorozatepizódoknál a szkript lehetőség szerint a sorozat borítóját mutatja.
- **Olvashatóbb keresési javaslatok.** A legördülő lista a keresőmezőhöz igazodik, és külön mutatja a címet, az évszámot és az elérhető feliratok számát.
- **Tömör lista egy kiválasztott filmhez.** Felül közös poszter, IMDb-értékelés és lenyitható filmismertető jelenik meg. Alatta rövid sorokban hasonlíthatók össze a feliratverziók.
- **Lenyitható feliratpanel.** Egy helyen érhetők el a fájlok, a feltöltő megjegyzése, az NFO, az AI-fordítás és a hozzászólások. A letöltési linkek közvetlenül elérhetők, az új hozzászólás mezője a panelen belül nyílik meg.
- **Áttekinthetőbb elrendezés.** A kereső és a fejléc rendezettebb, a keresés fölötti promóciós sáv és néhány hirdetési blokk helye felszabadul.

## Telepítés

1. Telepíts egy userscript-kezelőt a böngésződbe. [Violentmonkey](https://violentmonkey.github.io/get-it/) · [Tampermonkey](https://www.tampermonkey.net/)
2. Kattints a fenti **Telepítés** gombra, vagy nyisd meg a [nyers szkriptfájlt](https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js). A bővítmény telepítőablakában hagyd jóvá a szkript hozzáadását.
3. Nyisd meg vagy frissítsd az [OpenSubtitles.org magyar felületét](https://www.opensubtitles.org/hu).

Kézzel is telepíthető. Hozz létre egy új szkriptet a bővítményben, másold be a teljes [`opensubtitles.user.js`](opensubtitles.user.js) fájlt, majd mentsd el.

Ha korábban kézzel telepítetted, a meglévő példány tartalmát cseréld le. A következő verziókat a bővítmény frissítéskeresése tölti le, ha az automatikus frissítés engedélyezve van.

## Használat

A találat sorának törzsére kattintva nyílik meg a részletpanel. A **Letöltés** az OpenSubtitles letöltési linkjét használja. Az **Új hozzászólás** helyben nyitja meg a mezőt. Az oldal egyes műveleteihez, például a hozzászólás elküldéséhez, bejelentkezés szükséges.

A feliratadatok és a letöltések az OpenSubtitlesről származnak. A poszterek kereséséhez a szkript az IMDb címkeresőjét használja.

## Képernyőképek és kiadások

- [Képernyőképek mappája](images/)
- [Kiadások és változások](https://github.com/hajosattila/opensubtitles-org-refreshed/releases)

Független felhasználói szkript. [MIT licenc](LICENSE)
