# OpenSubtitles.org Refreshed

Az **OpenSubtitles.org Refreshed** a klasszikus oldal színvilágát viszi tovább, poszteres találati listával és olvashatóbb keresési javaslatokkal. Ha kiválasztasz egy filmet, az összes feliratverzióját egy közös poszter alatt böngészheted. Egy találatot lenyitva rögtön látod a letölthető fájlokat, a feltöltő megjegyzését és a hozzászólásokat.

[![Telepítés](https://img.shields.io/badge/Telep%C3%ADt%C3%A9s-userscript-34713c?style=for-the-badge)](https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js)

## Mi változik az oldalon?

- **Poszteres főoldal és találati lista.** A főoldalon kártyákon láthatod az új feliratokat. A találatok mellé IMDb-poszter kerül, az epizódok mellé pedig lehetőség szerint a sorozat borítója.
- **Olvashatóbb keresési javaslatok.** Gépelés közben külön látszik a cím, az évszám és az is, hogy hány felirat érhető el.
- **Tömör lista egy kiválasztott filmhez.** Ha kiválasztasz egy filmet, felül látod a posztert, az IMDb-pontszámot és a lenyitható ismertetőt. Alatta tömör sorokban hasonlíthatod össze a feliratverziókat.
- **Lenyitható feliratpanel.** Nyisd le a találatot, és ott lesznek a letölthető fájlok, a feltöltő megjegyzése, az NFO, az AI-fordítás és a hozzászólások.
- **Áttekinthetőbb elrendezés.** A fejléc és a kereső rendezettebb, és néhány promóciós blokk is eltűnik az útból.

## Telepítés

1. Telepíts egy userscript-kezelőt a böngésződbe. [Violentmonkey](https://violentmonkey.github.io/get-it/) · [Tampermonkey](https://www.tampermonkey.net/)
2. Kattints a fenti **Telepítés** gombra, vagy nyisd meg a [nyers szkriptfájlt](https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js). Amikor megnyílik a bővítmény ablaka, erősítsd meg a telepítést.
3. Nyisd meg vagy frissítsd az [OpenSubtitles.org magyar felületét](https://www.opensubtitles.org/hu).

Kézzel is telepíthető. Hozz létre egy új szkriptet a bővítményben, másold be a teljes [`opensubtitles.user.js`](opensubtitles.user.js) fájlt, majd mentsd el.

Ha korábban kézzel telepítetted, a meglévő példány tartalmát cseréld le. Ha engedélyezted az automatikus frissítést, a bővítmény intézi a további verziók letöltését.

## Használat

A felirat részleteihez kattints a találat sorára. A **Letöltés** közvetlenül az OpenSubtitles letöltését indítja. Az **Új hozzászólás** ugyanitt nyit egy szövegmezőt. A hozzászólás elküldéséhez jelentkezz be az OpenSubtitles-fiókodba.

A feliratadatok és a letöltések az OpenSubtitlesről származnak. A poszterek kereséséhez a szkript az IMDb címkeresőjét használja.

## Képernyőképek

[Képernyőképek mappája](images/)

Független felhasználói szkript. [MIT licenc](LICENSE)
