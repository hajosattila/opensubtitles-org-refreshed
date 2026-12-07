# OpenSubtitles.org Refreshed

<a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/boritokep.png"><img src="images/boritokep.png" alt="Képernyőkép az OpenSubtitles.org Refreshed felületéről" width="840"></a>

Az **OpenSubtitles.org Refreshed** a klasszikus oldal színvilágát viszi tovább, poszteres találati listával és olvashatóbb keresési javaslatokkal. Már a találati listában láthatod, melyik release-ekhez passzol egy felirat. Ha kiválasztasz egy filmet, az összes feliratverzióját egy közös poszter alatt böngészheted. Egy találatot lenyitva rögtön látod a letölthető fájlokat, a feltöltő megjegyzését és a hozzászólásokat.

[![Telepítés](https://img.shields.io/badge/Telep%C3%ADt%C3%A9s-userscript-34713c?style=for-the-badge)](https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js)

## Mi változik az oldalon?

- **Poszteres főoldal és találati lista.** A főoldalon kártyákon láthatod az új feliratokat. A találatok mellé IMDb-poszter kerül, az epizódok mellé pedig lehetőség szerint a sorozat borítója.
- **Olvashatóbb keresési javaslatok.** Gépelés közben külön látszik a cím, az évszám és az is, hogy hány felirat érhető el.
- **Tömör lista egy kiválasztott filmhez.** Ha kiválasztasz egy filmet, felül látod a posztert, az IMDb-pontszámot és a lenyitható ismertetőt. Alatta tömör sorokban hasonlíthatod össze a feliratverziókat.
- **Lenyitható feliratpanel.** Nyisd le a találatot, és ott lesznek a letölthető fájlok, a feltöltő megjegyzése, az NFO, az AI-fordítás és a hozzászólások.
- **Áttekinthetőbb elrendezés.** A fejléc és a kereső rendezettebb, és néhány promóciós blokk is eltűnik az útból.

## Képernyőképek

Kattints egy előnézetre a teljes kép megnyitásához.

<table>
  <tr>
    <td width="50%" align="center" valign="top"><strong>Filmek és sorozatok a listában</strong><br><a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/05-filmek-es-sorozatok.png"><img src="images/previews/05-filmek-es-sorozatok.png" alt="Filmek és sorozatepizódok a poszteres feliratlistában" width="350"></a></td>
    <td width="50%" align="center" valign="top"><strong>Részletek és hozzászólás</strong><br><a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/04-lenyilo-reszletek.png"><img src="images/previews/04-lenyilo-reszletek.png" alt="Lenyíló feliratpanel megnyitott hozzászólásmezővel" width="350"></a></td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><strong>Keresési javaslatok</strong><br><a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/02-keresesi-javaslatok.png"><img src="images/previews/02-keresesi-javaslatok.png" alt="Keresési javaslatok címmel, évszámmal és feliratszámmal" width="350"></a></td>
    <td width="50%" align="center" valign="top"><strong>Egy film feliratai</strong><br><a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/03-filmnezeti-lista.png"><img src="images/previews/03-filmnezeti-lista.png" alt="Kompakt feliratlista a Ragyogás filmoldalán" width="350"></a></td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><strong>Igényelt feliratok</strong><br><a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/06-igenyelt-feliratok.png"><img src="images/previews/06-igenyelt-feliratok.png" alt="Igényelt feliratok listája szűrőkkel és az Új kérés gombbal" width="350"></a></td>
    <td width="50%" align="center" valign="top"><strong>Felirat feltöltése</strong><br><a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/07-felirat-feltoltese.png"><img src="images/previews/07-felirat-feltoltese.png" alt="A feliratfeltöltő űrlap filmkeresővel és fájlválasztóval" width="350"></a></td>
  </tr>
  <tr>
    <td colspan="2" align="center" valign="top"><strong>Összetett keresés</strong><br><a href="https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/images/08-osszetett-kereses.png"><img src="images/previews/08-osszetett-kereses.png" alt="A lenyitott összetett kereső csoportosított film- és feliratszűrőkkel" width="350"></a></td>
  </tr>
</table>

## Telepítés

1. Telepíts egy userscript-kezelőt a böngésződbe. [Violentmonkey](https://violentmonkey.github.io/get-it/) · [Tampermonkey](https://www.tampermonkey.net/)
2. Kattints a fenti **Telepítés** gombra, vagy nyisd meg a [nyers szkriptfájlt](https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js). Amikor megnyílik a bővítmény ablaka, erősítsd meg a telepítést.
3. Nyisd meg vagy frissítsd az [OpenSubtitles.org magyar felületét](https://www.opensubtitles.org/hu).

Kézzel is telepíthető. Hozz létre egy új szkriptet a bővítményben, másold be a teljes [`opensubtitles.user.js`](opensubtitles.user.js) fájlt, majd mentsd el.

Ha korábban kézzel telepítetted, a meglévő példány tartalmát cseréld le. Ha engedélyezted az automatikus frissítést, a bővítmény intézi a további verziók letöltését.


Független felhasználói szkript. [MIT licenc](LICENSE)
