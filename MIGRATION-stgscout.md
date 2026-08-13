# Uppgradering stgscout: v2.0.0 → v3.3.0

Sammanställning av vad som hänt uppströms och vad som måste göras för kårens
uppsättning. Framtagen 2026-08-13.

## Nuläge (verifierat i script.google.com 2026-08-13)

Apps Script-projektet **ScoutnetSync**
(`1lbgZ2t1NXwo8QhiEmQ3mQ3OO-21Rq_WwoMbp6865cSsx8uYfVP3rGXsK`), bundet till
kalkylarket **stgscout_grupper**
(`1vjH6dPXmIGA2wRZhW2W_M--KyZSXttJX0Ut_jdmdtA0`, flikar `Grupper` +
`Medlemslistor`).

| | Live | Uppströms v3.3.0 |
|---|---|---|
| Arkitektur | All kod i projektet (6 filer, ~4300 rader) | Tunna omslag + biblioteket `ScoutnetSynkLib` |
| Bibliotek | **inget** | `ScoutnetSynkLib` |
| Tjänster | AdminDirectory, Sheets, AdminGroupsSettings | samma |
| Konfiguration | globala `var domain = ...` | `KONFIG_OBJECT.DOMAIN = ...` |
| Startfunktion | `Anvandare()` | `synkroniseraAnvandare()` |
| Kontaktsynk | finns ej | `Kontakter-Admin.gs` + webbapp |

Koden live motsvarar taggen `v2.0.0` (2021-09-09) plus kårens egna ändringar.
Senaste uppströms är `v3.3.0` (2025-03-26) — fyra släpp emellan.

## Kårens egna ändringar mot v2.0.0

Verifierat genom diff mellan live-koden och grenen `stg`:

1. **`recoveryEmail` sätts från `member.contact_alt_email`** i stället för
   `member.email` (`Anvandare.gs` rad 416/450/453). **Detta är den enda
   kodändringen som betyder något — och den går inte att behålla i v3.3.0**,
   se Risker nedan.
2. Radintervall i `Start_funktioner.gs`: `(0,25) (26,50) (51,100)` i stället för
   `(0,10) (11,20) (21,30)`. **Portad** till den här grenen.
3. `Medlemslistor` tmp-funktion kör rad 3 i stället för rad 1/5. **Portad.**
4. `userAccountConfig` med 18 poster. **Migrerad** till `KONFIG_OBJECT.USER_ACCOUNT_CONFIG`.

Ändringen "filtrerar ut alla Drakdräpare som ledare" (commit `224062b` på grenen
`stg`) ligger **inte** live — den innehåller dessutom en bugg
(`allMembers[i].startsWith(...)` anropas på ett objekt, inte på avdelningsnamnet,
och kastar `TypeError`). Behovet är i stället löst via egna listposter för
Svärdet/Skölden/Spjutet i `USER_ACCOUNT_CONFIG`. Den ska alltså inte portas.

## Konfigurationsändringar v2.0.0 → v3.3.0

Alla inställningar byter namn och flyttar in i `KONFIG_OBJECT`:

| v2.0.0 | v3.3.0 |
|---|---|
| `domain` | `KONFIG_OBJECT.DOMAIN` |
| `groupId` | `KONFIG_OBJECT.SCOUTNET_GROUP_ID` |
| `api_key_list_all` | `KONFIG_OBJECT.API_KEY_LIST_ALL` |
| `api_key_mailinglists` | `KONFIG_OBJECT.API_KEY_MAILINGLISTS` |
| `moderateContentEmail` | `KONFIG_OBJECT.MODERATE_CONTENT_EMAIL` |
| `syncUserContactInfo` | `KONFIG_OBJECT.SYNC_USER_CONTACT_INFO` |
| `syncUserAvatar` | `KONFIG_OBJECT.SYNC_USER_AVATAR` |
| `defaultUserAvatarUrl` | `KONFIG_OBJECT.DEFAULT_USER_AVATAR_URL` |
| `organisationType` | `KONFIG_OBJECT.ORGANISATION_TYPE` |
| `scoutnet_url` | `KONFIG_OBJECT.SCOUTNET_URL` |
| `userAccountConfig` | `KONFIG_OBJECT.USER_ACCOUNT_CONFIG` |
| `spreadsheetUrl_Grupper` | *borttagen* — skriptet är bundet till kalkylarket |

Nya inställningar som inte fanns i v2.0.0:

- `SHARE_STATISTICS_OF_RUNNING_SCRIPTS_AND_GROUP_INFORMATION` (v3.0.0) — satt till
  `false`. Notera att biblioteket i v3.3.0 varken läser inställningen eller
  innehåller någon statistikkod; den ligger kvar i mallen men gör inget.
- `EXCLUDE_EMAILS` (v3.3.0) — lista med adresser som aldrig ska hamna i kårens grupper.
- `DEFAULT_ORG_UNIT_PATH` / `SUSPENDED_ORG_UNIT_PATH` (v3.3.0) — var tidigare
  hårdkodat i `Anvandare.gs`. Värdena `/Scoutnet` och `/Scoutnet/Avstängda`
  motsvarar dagens beteende.
- Hela `Kontaktgrupper`-blocket (v3.0.0) — ny funktionalitet, används inte i dag.

## Risker att hantera före körning

### 1. Kalkylarket `Grupper` måste få en ny kolumn C — ALLVARLIGT

v3.x lade in kolumnen **"Etikett för synkronisering"** som index 2 (kolumn C).
Alla kolumner därefter flyttas ett steg åt höger:

| Fält | v2 (dagens ark) | v3.3.0 |
|---|---|---|
| namn | A | A |
| e-post | B | B |
| **etikett** | – | **C** |
| scoutnet_list_id | C | D |
| synk_option | D | E |
| scoutnet_list_id_send | E | F |
| synk_option_send | F | G |
| scoutnet_list_id_receive | G | H |
| synk_option_receive | H | I |
| customFooterText | I | J |
| groupId | J | K |
| cell_url | K | L |
| isArchived | L | M |
| group_moderate_content_email | M | N |
| felmeddelande | N | O |

Kårens ark har i dag v2-layouten (~50 grupprader). **Körs v3.3.0 mot det arket
utan att först infoga en tom kolumn C läses varje fält från fel kolumn** —
Scoutnet-id hämtas från etikettkolumnen, Grupp-ID från fel plats osv. Det kan
skriva fel medlemmar till fel Google-grupper.

Åtgärd: infoga en tom kolumn före nuvarande C i fliken `Grupper`, kör sedan
`skapaRubrikerGrupper()` för att sätta rubrikerna.

### 2. `recoveryEmail` byter beteende — MÄTT 2026-08-13

Uppströms bygger kontots adress som `förnamn.efternamn@DOMAIN`
(`Bibliotek/Anvandare-lib.gs:205`), **inte** från `member.email`. Uppströms
utgår alltså från att `member.email` är medlemmens *externa* adress, och då är
det rimligt att använda den som återställningsadress.

Kåren har motsatt konvention: huvudadressen i Scoutnet sätts till
`x.y@stgscout.se`. Mätning mot Scoutnet-API:t 2026-08-13:

- 296 medlemmar totalt: **95** har `@stgscout.se` som huvudadress, 200 har en
  extern adress, 1 saknar adress.
- 286 konton finns under `/Scoutnet` (161 av dem avstängda). 162 har en
  återställningsadress satt.
- **92 konton får `recoveryEmail` = sin egen adress** när v3-synken körs.

Det kraschar inte: 8 konton låg redan i det läget, så Google accepterar en
självrefererande återställningsadress. Synken rapporterar alltså lyckad körning
samtidigt som den tyst skriver över korrekta alternativadresser.

Rätt fält för kårens konvention är Scoutnets **"Alternativ e-post"**
(`contact_alt_email`) — precis det som v2-anpassningen använde. Värdena går
alltid att återskapa från Scoutnet eftersom fältet ligger kvar där.

Säkerhetskopia av läget före körning finns i fliken
`backup_recovery_2026-08-13` (286 konton, kolumnerna primaryEmail,
recoveryEmail, recoveryPhone, orgUnitPath, suspended).



Biblioteket i v3.3.0 sätter `user.recoveryEmail = member.email`
(`Bibliotek/Anvandare-lib.gs` rad 456). Kårens anpassning som använder
`member.contact_alt_email` finns inte där, och funktionen `getScoutleaders_()`
är privat i biblioteket. Eftersom biblioteket inte går att redigera finns tre
vägar:

1. Acceptera uppströms beteende (återställningsadress = `member.email`).
2. Lägga ett ärende/PR uppströms om att göra fältet konfigurerbart.
3. Kopiera bibliotekskoden till projektet i stället för att länka biblioteket —
   ger tillbaka full kontroll men då är man tillbaka i manuell uppgradering.

Beslut behövs innan användarsynken körs skarpt.

### 3. `Medlemslistor` — rättad bugg

I v2 pekade både `email_cc` och `email_bcc` på kolumnindex 11. v3.3.0 rättar
`email_bcc` till 12. Kontrollera att kolumn M i fliken `Medlemslistor`
innehåller bcc-adresser och inget annat.

## Rorkultingarna (lista 16602) — tillagd i USER_ACCOUNT_CONFIG

Tillagd sist, precis före `7625 (Övriga)`, med `orgUnitPath: "Avdelningar/Rover"`.

Listan har 18 medlemmar, alla på avdelningen Rorkultingarna, födda 2004–2007.
Simulering mot Scoutnet-API:t (först matchande lista vinner, `Anvandare-lib.gs:59`)
ger detta utfall:

- 6 med ledarroll matchas av tidigare listor och behåller sin org-enhet
  (`styrelsen`, `Väst-ledare`, `Flocken-ledare`, `ledare`).
- 7 matchas av listan `funk` (7419) → `Kårfunk/Övriga`.
- **5 matchades tidigare av ingen lista alls**: Kerstin Frejd, Simon Persson Holm,
  Anna Campbell, Olle Blix Inganäs, Emelina Alnebo. De har konton i dag, men
  eftersom `synkroniseraAnvandare()` stänger av alla konton i `/Scoutnet` som
  ingen lista matchar (`Anvandare-lib.gs:103-105`) hade de blivit **avstängda**
  vid nästa körning. Den nya posten håller dem aktiva i `Avdelningar/Rover`.

Notera: de 5 som i dag **saknar** stgscout.se-konto (Julia Carlheim-Gyllenskiöld,
Arvid Wegler, Léo Bonnel, Emil Örnstedt, Emanuel Malm) matchas redan av `funk`
respektive `Väst-ledare`. Den nya posten ger dem alltså inga konton — de borde
redan ha fått konton av befintlig konfiguration. Att de saknas tyder på att
användarsynken inte har körts eller inte gått igenom på länge, vilket stämmer med
att projektet står kvar på v2.0.0. Kontrollera detta vid första körningen efter
uppgraderingen.

## GENOMFÖRD 2026-08-13 ca 22:00–22:35

Uppgraderingen är utförd skarpt i projektet **ScoutnetSync** och kalkylarket
**stgscout_grupper**. Steg och verifiering:

1. **Säkerhetskopia**: "Kopia av stgscout_grupper"
   (`13uVlXxTfZVpDfuisB7j0_2LNYnWD-vBsoc7h3dt-ApI`) med bifogad Apps Script-kod.
   Verifierad: 60 rader, rubriker och sista raden intakta.
2. **Kolumn C infogad** i fliken `Grupper`. Verifierat maskinellt att alla 60
   rader är exakt säkerhetskopians rader med en tom cell inskjuten på index 2 —
   0 avvikelser.
3. **Bibliotek** `ScoutnetSynkLib` (`1hTxtv3wkqkwNOAIlCyF0mze1ADRHGI3fqnpeOCd2N-ghuugH_El9ErB3`)
   tillagt, **version 5** (högsta tillgängliga).
4. **Alla sex projektfiler ersatta** med v3.3.0-omslagen, konfigurationen
   inlagd med skarpa API-nycklar. Verifierat efter omladdning att inga
   v2-konstruktioner finns kvar och att alla filer anropar `ScoutnetSynkLib`.
5. **`skapaRubrikerGrupper()`** kört — kolumn C har nu rubriken
   "Etikett för synkronisering" och data ligger på v3:s index.
6. **`checkKonfigIsOk()`** kört — samtliga kontroller KORREKT.
7. **`synkroniseraGrupperTestsynk()`** kört (rad 3–10, 45,7 s, Slutfört).
   0 rader har felmeddelande, grupp-ID orörda.
8. **Utlösarna omdöpta**: `Anvandare` → `synkroniseraAnvandare`,
   `GrupperAllaRader` → `synkroniseraGrupperAllaRader`. Head och tiderna
   (03:00–04:00 respektive 05:00–06:00) oförändrade.

Kvarstår: se avsnittet om `recoveryEmail` nedan samt flytt till ett
icke-personligt konto (`scoutnet-sync@stgscout.se`) och Delad enhet, där
utlösarna behöver återskapas eftersom utlösarägarskap inte går att flytta.

## Fem döda Scoutnet-listor borttagna 2026-08-13

Körningen av `synkroniseraAnvandare` 22:55 **misslyckades** efter 422 s. Loggen
visade `Gick ej att hämta listan ... från Scoutnet` för fem listor, följt av
`IllegalStateException`. Orsaken är att listorna inte längre finns i Scoutnet —
API:t svarar med en 404-sida ("Sidan fanns inte!"), identisk för alla fem, och
de saknas i listindexet som innehåller 53 listor:

| Lista | Namn i konfigurationen | Org-enhet som blir utan |
|---|---|---|
| 7437 | PG Nord ledare | `Ledare/Äventyrare/Nord` |
| 7439 | PG Syd ledare | `Ledare/Äventyrare/Syd` |
| 7442 | Svärdetledare | `Ledare/Utmanare/Svärdet` |
| 7395 | Båtfogdar | `Kårfunk/Båt` |
| 3673 | Svärdet Scouter | `Utmanare/Svärdet` |

Efterföljarlistorna är redan täckta av `7418 (Ledare)`: samtliga 5 i
`16403 (Ost - ledare)` och båda 2 i `10546 (spjutet-ledare)`. Ingen förlorar
alltså sitt konto när posterna tas bort — de hamnar i `Ledare/Övriga` i stället
för en egen org-enhet.

**Obs:** detta gick *inte* att verifiera för `7395 (Båtfogdar)`. Listan svarar
404, så det går inte att se vilka som stod på den. Kontrollera att
båtfunktionärerna täcks av `7418`/`7419` innan nästa fullständiga användarsynk.

Kvarvarande 14 listor är kontrollerade mot Scoutnets listindex och finns alla.
Fliken `Grupper` använder inga döda list-id.

## Föreslagen ordning

1. Ta en kopia av kalkylarket **stgscout_grupper** som säkerhetskopia.
2. Infoga ny kolumn C i fliken `Grupper` (se punkt 1 ovan).
3. Lägg till biblioteket `ScoutnetSynkLib` i projektet och välj senaste versionen.
4. Ersätt de sex projektfilerna med de tunna omslagen från den här grenen och
   klistra in `Konfiguration.gs` med riktiga API-nycklar.
5. Kör `checkKonfigIsOk()` — den validerar hela `KONFIG_OBJECT`.
6. Kör `skapaRubrikerGrupper()` och `skapaRubrikerMedlemslistor()`.
7. Kör `synkroniseraAnvandare()` och `synkroniseraGrupperTestsynk()` manuellt en
   gång — nya behörigheter behöver godkännas.
8. Kontrollera/uppdatera tidsutlösarna: de pekar i dag på de gamla namnen
   `Anvandare` och `Grupper` som inte längre finns.

Uppströms instruktion: <https://github.com/Scouterna/Google-Scoutnet-synk/wiki/Uppdatera-version>
