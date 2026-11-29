/**
 * @author Emil Öhman <emil.ohman@scouterna.se>
 * @website https://github.com/Scouterna
 * @version 2025-03-26
 *
 * STGSCOUT: Anpassad för Sankt Görans Scoutkår (stgscout.se).
 * Migrerad 2026-08-13 från v2.0.0-formatet (globala "var") till v3.3.0 (KONFIG_OBJECT).
 */


/**
 * Kontrollerar om inställningarna i Konfiguration.gs verkar korrekta
 */
function checkKonfigIsOk() {
  ScoutnetSynkLib.checkDataFromKonfig(KONFIG_OBJECT);
}

const KONFIG_OBJECT = {};

KONFIG_OBJECT.DOMAIN = "stgscout.se";

KONFIG_OBJECT.SCOUTNET_GROUP_ID = "740";

//Hemliga API-nycklar hämtas lat (lazy getter) från Apps Scripts Skriptegenskaper:
//  Projektinställningar (kugghjulet) -> Skriptegenskaper:
//    SCOUTNET_API_KEY_LIST_ALL
//    SCOUTNET_API_KEY_MAILINGLISTS
//Lazy getter säkerställer att PropertiesService aldrig anropas under onOpen() (AuthMode.NONE).
function stgKonfig_getScriptProperty_(key) {
  const val = PropertiesService.getScriptProperties().getProperty(key);
  if (!val) {
    console.error("Saknar skriptegenskapen '%s'. Lägg in den under Projektinställningar -> Skriptegenskaper i Apps Script.", key);
    return "";
  }
  return val.trim();
}

//Get a detailed csv/xls/json list of all members
Object.defineProperty(KONFIG_OBJECT, "API_KEY_LIST_ALL", {
  enumerable: true,
  configurable: true,
  get: function() {
    return stgKonfig_getScriptProperty_("SCOUTNET_API_KEY_LIST_ALL");
  }
});

//Get a csv/xls/json list of members, based on mailing lists you have set up
Object.defineProperty(KONFIG_OBJECT, "API_KEY_MAILINGLISTS", {
  enumerable: true,
  configurable: true,
  get: function() {
    return stgKonfig_getScriptProperty_("SCOUTNET_API_KEY_MAILINGLISTS");
  }
});

//E-post eller scoutnetListId för vart mejl om misstänkt spam till grupper ska skickas till
KONFIG_OBJECT.MODERATE_CONTENT_EMAIL = "torbjorn.einarsson@stgscout.se";

//Lista med e-postadresser som ska exkluderas från kårens grupper/e-postlistor om de finns
KONFIG_OBJECT.EXCLUDE_EMAILS = [];

//Inställning om viss kontaktinformation ska synkroniseras till användares Google Workspace-konto
KONFIG_OBJECT.SYNC_USER_CONTACT_INFO = true;

//Inställning om medlems profilbild ska synkroniseras till användares Google Workspace-konto
KONFIG_OBJECT.SYNC_USER_AVATAR = true;

//Inställningar för kårkontomejl (välkomst, 5 dagars lösenordsutgång, 7-dagars påminnelse, återaktivering, lösenordshjälp, 2FA).
//Själva mejlmallarna ligger i Mejl_mallar.gs (delbara via GitHub).
//Vill du åsidosätta någon specifik mall lokalt för kåren räcker det att ange samma nyckel nedan (t.ex. KONFIG_OBJECT.WELCOME_EMAIL_BODY = "...").
KONFIG_OBJECT.SEND_WELCOME_EMAIL = true;
KONFIG_OBJECT.SEND_WELCOME_REMINDER_EMAIL = true;
KONFIG_OBJECT.SEND_REACTIVATION_EMAIL = true;
KONFIG_OBJECT.WELCOME_EMAIL_PASSWORD_EXPIRY_DAYS = 5;
KONFIG_OBJECT.WELCOME_REMINDER_AFTER_DAYS = 7;
KONFIG_OBJECT.WELCOME_EMAIL_ADMIN_EMAIL = "admin@stgscout.se";
KONFIG_OBJECT.WELCOME_EMAIL_SENDER_NAME = "Sjöscoutkåren S:t Göran";
KONFIG_OBJECT.WELCOME_EMAIL_SENDER_FROM = ""; //Lämna tom för att skicka från kontot som kör skriptet, eller ange ett godkänt Gmail-alias
KONFIG_OBJECT.WELCOME_EMAIL_REPLY_TO = "admin@stgscout.se";
KONFIG_OBJECT.WELCOME_EMAIL_BCC = "admin@stgscout.se"; //Blindkopia på utskickade kårkontomejl (kan lämnas tom eller bytas ut)

//Inställning om statistik över funktioner som körs ska delas med utvecklaren
KONFIG_OBJECT.SHARE_STATISTICS_OF_RUNNING_SCRIPTS_AND_GROUP_INFORMATION = false;

//Adress till profilbild att använda för Googlekonton om ingen finns i Scoutnet
KONFIG_OBJECT.DEFAULT_USER_AVATAR_URL = "https://web.cdn.scouterna.net/uploads/sites/57/2021/05/avatar.png";

//Sökväg för underorganisation där alla användarekonton ska synkas
KONFIG_OBJECT.DEFAULT_ORG_UNIT_PATH = "/Scoutnet";

//Sökväg för underorganisationen för avstängda användarkonton
KONFIG_OBJECT.SUSPENDED_ORG_UNIT_PATH = KONFIG_OBJECT.DEFAULT_ORG_UNIT_PATH + "/" + "Avstängda";

//Typ av organisationsenhet
KONFIG_OBJECT.ORGANISATION_TYPE = "group";

//Adressen till Scoutnet. Ska ej ändras
KONFIG_OBJECT.SCOUTNET_URL = "www.scoutnet.se";


/**
 * scoutnetId = id för e-postlistan i Scoutnet
 * orgUnitPath = sökvägen till underorganisationen relativt ( /Scoutnet )
 * Om en person finns i flera e-postlistor hamnar personen i den lista som står först här nedan.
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
  {
    scoutnetListId: "8739, (Sköldenledare)",
    orgUnitPath: "Ledare/Utmanare/Skölden",
    description: "Ledare Drakdräparna Skölden"
  },
  {
    scoutnetListId: "7424, (RoverScouter)",
    orgUnitPath: "Avdelningar/Rover",
    description: "Rover scouter"
  },
  {
    //Listan 7418 har tva regler i Scoutnet. Ett anrop utan rule_id ger BARA
    //regel 9645 (rollbaserad), inte foreningen av bada. Darfor anges regeln
    //24776 (Ledar-avdelning) explicit som ett andra anrop.
    scoutnetListId: "7418 (Ledare roll), 7418&rule_id=24776 (Ledar-avdelning)",
    orgUnitPath: "Ledare",
    description: "Ledare via roll eller avdelningstillhorighet"
  },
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
 * Inställningar för Kontaktgrupper - används ej av kåren i dag
 */
KONFIG_OBJECT.GROUP_NAME = "Sankt Görans Scoutkår";
KONFIG_OBJECT.MAX_NUMBER_OF_CONTACTS_FORCE_UPDATE = 10;
KONFIG_OBJECT.STORE_CONTACTS_RELATIVES_FOR_ADULTS = false;
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_SUBJECT = "Användaruppgifter - Google kontaktgrupper synkning";
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_SENDER_NAME = "";
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_SENDER_FROM = "";
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_PLAINBODY = "Hej, Du har nyss försökt autentisera dig med en felaktig kombination av e-postadress och lösenord för att synkronisera kontaktgrupper. Vänligen använd följande uppgifter i stället: E-postadress: {{userEmail}} Lösenord: {{password}} Mvh " + KONFIG_OBJECT.GROUP_NAME;
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_CREDENTIALS_HTMLBODY = '<div dir="ltr">Hej,<div><br></div><div>Du har nyss försökt autentisera dig med en felaktig kombination av e-postadress och lösenord för att synkronisera kontaktgrupper.</div><div><br></div><div>E-postadress: {{userEmail}}</div><div>Lösenord: {{password}}</div><div><br></div><div>Mvh</div><div>' + KONFIG_OBJECT.GROUP_NAME + '</div></div>';

KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_SUBJECT = "Inkomplett medlemsprofil i Scoutnet funnen - {{memberFullname}}";
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_TO = "";
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_SENDER_NAME = "";
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_SENDER_FROM = "";
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_PLAINBODY = "Hej, En inkomplett matchning har hittats mellan två medlemmar (ett barn och en vuxen) i Scoutnet. Vänligen komplettera uppgifterna med e-post/telefonnummer för medlem {{memberFullname}} i fältet Anhörig {{relativeNumber}} hos denna medlem. Direktlänk för denna medlem är https://" + KONFIG_OBJECT.SCOUTNET_URL + "/organisation/user/{{member_no}} Mvh " + KONFIG_OBJECT.GROUP_NAME;
KONFIG_OBJECT.CONTACT_GROUPS_EMAIL_PARTIAL_MEMBER_MATCH_HTMLBODY = '<div dir="ltr">Hej,<div><br></div><div>En inkomplett matchning har hittats mellan två medlemmar (ett barn och en vuxen) i Scoutnet.</div><div><br></div><div>Mvh</div><div>' + KONFIG_OBJECT.GROUP_NAME + '</div></div>';

//Ord som står i en medlems anteckningar som ska med i synkning men bytas ut mot något annat
KONFIG_OBJECT.NOTE_KEYS_TO_REPLACE = [];
