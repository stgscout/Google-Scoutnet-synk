/**
 * @author Emil Öhman <emil.ohman@scouterna.se>
 * @website https://github.com/Scouterna
 * @version 2025-03-26
 *
 * STGSCOUT: Anpassad för Sankt Görans Scoutkår (stgscout.se), migrerad från
 * v2.0.0-formatet (globala "var") till v3.x-formatet (KONFIG_OBJECT).
 *
 * OBS: API-nycklarna nedan är PLATSHÅLLARE. De riktiga nycklarna hålls utanför
 * git (se Konfiguration_secret_stgscout_v3.gs lokalt) och ska klistras in
 * manuellt i Apps Script-projektet.
 */


/**
 * Kontrollerar om inställningarna i Konfiguration.gs verkar korrekta
 */
function checkKonfigIsOk() {
  ScoutnetSynkLib.checkDataFromKonfig(KONFIG_OBJECT);
}

const KONFIG_OBJECT = {};

KONFIG_OBJECT.DOMAIN = "stgscout.se"; //Domänen/Webbsideadressen utan till kåren utan www och som används i Google Workspace

KONFIG_OBJECT.SCOUTNET_GROUP_ID = "740"; //Kår-ID för webbtjänster som kan hittas i Scoutnet om du har tillräcklig behörighet


//Get a detailed csv/xls/json list of all members
//Används bland annat för att synkronisera användarkonton med Scoutnet
//Används vid synkronisering för kårer, ej distrikt
KONFIG_OBJECT.API_KEY_LIST_ALL = "SATT_IN_RIKTIG_NYCKEL"; //Kan hittas i Scoutnet om du har tillräcklig behörighet

//Get a csv/xls/json list of members, based on mailing lists you have set up
//Används bland annat för att synkronisera Google grupper med Scoutnet
KONFIG_OBJECT.API_KEY_MAILINGLISTS = "SATT_IN_RIKTIG_NYCKEL"; //Kan hittas i Scoutnet om du har tillräcklig behörighet

//E-post eller scoutnetListId för vart mejl om misstänkt spam till grupper ska skickas till
//För e-postlistor som anges skickas endast till primär e-postadress listad i Scoutnet
//T.ex "webmaster@minscoutkår.se, 1234"
KONFIG_OBJECT.MODERATE_CONTENT_EMAIL = "torbjorn.einarsson@stgscout.se";

//NYTT i v3.3.0
//Lista med e-postadresser som ska exkluderas från kårens grupper/e-postlistor om de finns
KONFIG_OBJECT.EXCLUDE_EMAILS = [];

//Inställning om viss kontaktinformation ska synkroniseras till användares Google Workspace-konto
KONFIG_OBJECT.SYNC_USER_CONTACT_INFO = true;

//Inställning om medlems profilbild ska synkroniseras till användares Google Workspace-konto
KONFIG_OBJECT.SYNC_USER_AVATAR = true;

//NYTT i v3.0.0
//Inställning om statistik över funktioner som körs och kontaktinformation till kåren ska delas med utvecklaren
KONFIG_OBJECT.SHARE_STATISTICS_OF_RUNNING_SCRIPTS_AND_GROUP_INFORMATION = false; //Ändra till true om du vill dela statistik

//Adress till profilbild att använda för Googlekonton om ingen finns i Scoutnet
KONFIG_OBJECT.DEFAULT_USER_AVATAR_URL = "https://web.cdn.scouterna.net/uploads/sites/57/2021/05/avatar.png";

//NYTT i v3.3.0 (var tidigare hårdkodat i Anvandare.gs)
//Sökväg för underorganisation där alla användarekonton ska synkas
KONFIG_OBJECT.DEFAULT_ORG_UNIT_PATH = "/Scoutnet";

//NYTT i v3.3.0 (var tidigare hårdkodat i Anvandare.gs)
//Sökväg för underorganisationen för avstängda användarkonton
KONFIG_OBJECT.SUSPENDED_ORG_UNIT_PATH = KONFIG_OBJECT.DEFAULT_ORG_UNIT_PATH + "/" + "Avstängda";

//Typ av organisationsenhet
KONFIG_OBJECT.ORGANISATION_TYPE = "group"; //Ska enbart ändras om du kör programmet för ett distrikt. Ska då bytas till district

//Adressen till Scoutnet. Ska ej ändras
KONFIG_OBJECT.SCOUTNET_URL = "www.scoutnet.se"; //Scoutnets webbadress


/**
 * scoutnetId = id för e-postlistan i Scoutnet
 * orgUnitPath = sökvägen till underorganisationen relativt sökvägen där alla synkroniserade konton hamnar ( /Scoutnet )
 * Om en person finns i flera e-postlistor hamnar personen i den listas först här nedan.
 * T.ex om man vill har en underorganisation för alla medlemmar och en för endast ledare ska den för ledare skrivas först,
 * för annars hamnar alla ledare i den underorganisationen
 * Underorganisationerna skapas automatiskt om de inte finns sedan innan, men inga kommar tas bort om man byter namn här
 * Det går att ha flera nivår på underorgansiationer. T.ex /Scoutnet/Kårfunktionärer/Ledare/Spårarledare vilket då skrivs
 * som Kårfunktionärer/Ledare/Spårarledare nedan
 */
KONFIG_OBJECT.USER_ACCOUNT_CONFIG = [
  {
    scoutnetListId: "7396",
    orgUnitPath: "Styrelsen",
    description: "gruppen med personer i Styrelsen"
  },
  {
    scoutnetListId: "7428, (Stimmet ledare)",
    orgUnitPath: "Ledare/Spårare/Stimmet",
    description: "Ledare Stimmet"
  },
  {
    scoutnetListId: "7430, (Flocken ledare)",
    orgUnitPath: "Ledare/Spårare/Flocken",
    description: "Ledare Flocken"
  },
  {
    scoutnetListId: "7433, (Styrbord ledare)",
    orgUnitPath: "Ledare/Upptäckare/Styrbord",
    description: "Ledare Styrbord"
  },
  {
    scoutnetListId: "7435, (Babord ledare)",
    orgUnitPath: "Ledare/Upptäckare/Babord",
    description: "Ledare Babord"
  },
  {
    scoutnetListId: "7441, (PG Väst ledare)",
    orgUnitPath: "Ledare/Äventyrare/Väst",
    description: "Ledare Primusgastarna Väst"
  },
  //BORTTAGNA 2026-08-13: listorna 7437 (PG Nord ledare) och 7439 (PG Syd ledare)
  //finns inte längre i Scoutnet (API:t svarar 404). Avdelningarna har ersatts av
  //Primus Ost, lista 16403 "Ost - ledare". Samtliga 5 i den listan täcks redan av
  //7418 (Ledare) nedan, så ingen förlorar sitt konto.
  {
    scoutnetListId: "8739, (Sköldenledare)",
    orgUnitPath: "Ledare/Utmanare/Skölden",
    description: "Ledare Drakdräparna Skölden"
  },
  //BORTTAGEN 2026-08-13: lista 7442 (Svärdetledare) finns inte längre i Scoutnet.
  //Utmanaravdelningarna är i dag Skölden och Spjutet. Spjutets ledare (lista 10546)
  //täcks redan av 7418 (Ledare).
  {
    scoutnetListId: "7424, (RoverScouter)",
    orgUnitPath: "Avdelningar/Rover",
    description: "Rover scouter"
  },
  {
    scoutnetListId: "7418 (Ledare)",
    orgUnitPath: "Ledare/Övriga",
    description: "Övriga ledare"
  },
  //BORTTAGEN 2026-08-13: lista 7395 (Båtfogdar) finns inte längre i Scoutnet.
  //Ingen uppenbar efterföljare i listindexet - kontrollera om båtfunktionärerna
  //ska ha en egen lista igen, annars fångas de av 7419 (Funk).
  {
    scoutnetListId: "7419 (Funk)",
    orgUnitPath: "Kårfunk/Övriga",
    description: "Övriga funktionärer"
  },
  {
    scoutnetListId: "8740 (Skölden Scouter)",
    orgUnitPath: "Utmanare/Skölden",
    description: "Utmanare Drakdräparna Skölden"
  },
  //BORTTAGEN 2026-08-13: lista 3673 (Svärdet Scouter) finns inte längre i Scoutnet.
  //Utmanarscouterna ligger i dag i Skölden (8740) och Spjutet (10547) nedan.
  {
    scoutnetListId: "10547 (Spjutet Scouter)",
    orgUnitPath: "Utmanare/Spjutet",
    description: "Utmanare Drakdräparna Spjutet"
  },
  {
    //Placerad efter ledarlistorna: de i Rorkultingarna som har ledarroll matchas
    //redan av en tidigare lista och behåller sin org-enhet under Ledare/...
    scoutnetListId: "16602 (Rorkultingarna)",
    orgUnitPath: "Avdelningar/Rover",
    description: "Rorkultingarna"
  },
  {
    scoutnetListId: "7625 (Övriga)",
    orgUnitPath: "Övriga",
    description: "Övriga (=Grupp1)"
  }
];


/**
 * Inställningar för Kontaktgrupper
 *
 * STGSCOUT: Kontaktsynkronisering (Kontakter-Admin.gs / Kontakter-Anvandare.gs) är
 * ny funktionalitet i v3.0.0 och används inte av kåren i dag. Inställningarna nedan
 * ligger kvar som mall ifall funktionen ska tas i bruk.
 */
//Scoutkårens namn
KONFIG_OBJECT.GROUP_NAME = "Sankt Görans Scoutkår";

//Max antal tvingade uppdatering per användare tills det nollställs
KONFIG_OBJECT.MAX_NUMBER_OF_CONTACTS_FORCE_UPDATE = 10;

//Om information om vuxnas anhöriga ska synkroniseras eller ej. Om de synkroniseras hamnar de i noteringsfältet
KONFIG_OBJECT.STORE_CONTACTS_RELATIVES_FOR_ADULTS = false;

//Ämne på e-post som skickar användaruppgifter för kontaktsynkronisering
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_SUBJECT = "Användaruppgifter - Google kontaktgrupper synkning";

//Avsändarnamn på e-post som skickar användaruppgifter för kontaktsynkronisering
//Om inget sätts används namnet på användarkontot som kör skriptet
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_SENDER_NAME = "";

//Avsändare-post på e-post som skickar användaruppgifter för kontaktsynkronisering
//Avsändaradressen måste finnas upplagd som alias i din Gmail
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_SENDER_FROM = "";

//Skapa din egen med hjälp av funktionen testGetHtmlEmailBody
/***Brödtext enkel***/
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_PLAINBODY = "Hej, Du har nyss försökt autentisera dig med en felaktig kombination av e-postadress och lösenord för att synkronisera kontaktgrupper. Vänligen använd följande uppgifter i stället: E-postadress: {{userEmail}} Lösenord: {{password}} Mvh " + KONFIG_OBJECT.GROUP_NAME;
/***Brödtext enkel - Slut***/

/***Brödtext Html***/
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_HTMLBODY = '<div dir="ltr">Hej,<div><br></div><div>Du har nyss försökt autentisera dig med en felaktig kombination av e-postadress och lösenord för att synkronisera kontaktgrupper.</div><div><br></div><div>Vänligen använd följande uppgifter i stället:</div><div><br></div><div>E-postadress: {{userEmail}}</div><div>Lösenord: {{password}}</div><div><br></div><div>Mvh</div><div>' + KONFIG_OBJECT.GROUP_NAME + '</div></div>';
/***Brödtext Html - Slut***/


/**
 * Inställningar för Kontaktgrupper - skicka e-brev vid inkomplett medlemsmatchning
 */
//Ämne på e-post som upplyser om inkomplett matchning mellan två medlemmar (ett barn och en vuxen)
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_SUBJECT = "Inkomplett medlemsprofil i Scoutnet funnen - {{memberFullname}}";

//Mottagaradress för vart e-brev som upplyser om inkomplett matchning mellan två medlemmar (ett barn och en vuxen) ska skickas
//Vanligtvis e-postadressen till kårens medlemsansvarig
//Om inget sätt kommer inte några e-brev skickas som upplyser om inkomplett matchning
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_TO = "";

//Avsändarnamn på e-post som upplyser om inkomplett matchning mellan två medlemmar (ett barn och en vuxen)
//Om inget sätts används namnet på användarkontot som kör skriptet
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_SENDER_NAME = "";

//Avsändare-post som upplyser om inkomplett matchning mellan två medlemmar (ett barn och en vuxen)
//Avsändaradressen måste finnas upplagd som alias i din Gmail
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_SENDER_FROM = "";

//Skapa din egen med hjälp av funktionen testGetHtmlEmailBody
/***Brödtext enkel***/
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_PLAINBODY = "Hej, En inkomplett matchning har hittats mellan två medlemmar (ett barn och en vuxen) i Scoutnet. Vänligen komplettera uppgifterna med e-post/telefonnummer för medlem {{memberFullname}} i fältet Anhörig {{relativeNumber}} hos denna medlem. Direktlänk för denna medlem är https://" + KONFIG_OBJECT.SCOUTNET_URL + "/organisation/user/{{member_no}} Mvh " + KONFIG_OBJECT.GROUP_NAME;
/***Brödtext enkel - Slut***/

/***Brödtext Html***/
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_HTMLBODY = '<div dir="ltr">Hej,<div><br></div><div>En inkomplett matchning har hittats mellan två medlemmar (ett barn och en vuxen) i Scoutnet. </div><div><br></div><div>Vänligen komplettera uppgifterna med e-post/telefonnummer för medlem {{memberFullname}} i fältet Anhörig {{relativeNumber}} hos denna medlem.</div><div><br></div><div>Direktlänk för denna medlem är https://' + KONFIG_OBJECT.SCOUTNET_URL + '/organisation/user/{{member_no}}</div><div><br></div><div>Mvh</div><div>' + KONFIG_OBJECT.GROUP_NAME + '</div></div>';
/***Brödtext Html - Slut***/

//Ord som står i en medlems anteckningar som ska med i synkning men bytas ut mot något annat
KONFIG_OBJECT.NOTE_KEYS_TO_REPLACE = [];
