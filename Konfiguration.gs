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

//Get a detailed csv/xls/json list of all members
KONFIG_OBJECT.API_KEY_LIST_ALL = "SATT_IN_RIKTIG_NYCKEL";

//Get a csv/xls/json list of members, based on mailing lists you have set up
KONFIG_OBJECT.API_KEY_MAILINGLISTS = "SATT_IN_RIKTIG_NYCKEL";

//E-post eller scoutnetListId för vart mejl om misstänkt spam till grupper ska skickas till
KONFIG_OBJECT.MODERATE_CONTENT_EMAIL = "torbjorn.einarsson@stgscout.se";

//Lista med e-postadresser som ska exkluderas från kårens grupper/e-postlistor om de finns
KONFIG_OBJECT.EXCLUDE_EMAILS = [];

//Inställning om viss kontaktinformation ska synkroniseras till användares Google Workspace-konto
KONFIG_OBJECT.SYNC_USER_CONTACT_INFO = true;

//Inställning om medlems profilbild ska synkroniseras till användares Google Workspace-konto
KONFIG_OBJECT.SYNC_USER_AVATAR = true;

//Inställningar för välkomstmejl, lösenordsutgång (5 dagar) och påminnelsemejl vid nya Google-konton
KONFIG_OBJECT.SEND_WELCOME_EMAIL = true;
KONFIG_OBJECT.SEND_WELCOME_REMINDER_EMAIL = true;
KONFIG_OBJECT.SEND_REACTIVATION_EMAIL = true;
KONFIG_OBJECT.WELCOME_EMAIL_PASSWORD_EXPIRY_DAYS = 5;
KONFIG_OBJECT.WELCOME_REMINDER_AFTER_DAYS = 7;
KONFIG_OBJECT.WELCOME_EMAIL_ADMIN_EMAIL = "admin@stgscout.se";
KONFIG_OBJECT.WELCOME_EMAIL_SENDER_NAME = "Sjöscoutkåren S:t Göran";
KONFIG_OBJECT.WELCOME_EMAIL_SENDER_FROM = ""; //Lämna tom för att skicka från kontot som kör skriptet, eller ange ett godkänt Gmail-alias
KONFIG_OBJECT.WELCOME_EMAIL_REPLY_TO = "admin@stgscout.se";
KONFIG_OBJECT.WELCOME_EMAIL_BCC = "admin@stgscout.se"; //Blindkopia på utskickade välkomst-, påminnelse- och lösenordsmejl (kan lämnas tom eller bytas ut)

KONFIG_OBJECT.WELCOME_EMAIL_SUBJECT = "Välkommen till ditt konto hos Sjöscoutkåren S:t Göran ({{primaryEmail}})";
KONFIG_OBJECT.WELCOME_EMAIL_BODY = [
  "Hej {{firstName}},",
  "",
  "Välkommen till ditt konto i Sjöscoutkåren S:t Görans e-post-, Drive-, kalender- och chattjänster.",
  "Ditt konto finns hos Google Workspace for Nonprofits och synkas med Scoutnet.",
  "Dina uppgifter därifrån har använts för att sätta upp ditt konto.",
  "",
  "Dina uppgifter är:",
  "Konto: {{primaryEmail}}",
  "Återställnings-epost: {{recoveryEmail}}",
  "Återställnings-mobilnummer: {{recoveryPhone}}",
  "",
  "Du har fått ett tillfälligt lösenord som är: {{temporaryPassword}}",
  "",
  "Så här kommer du igång (gör första inloggningen i en webbläsare):",
  "1. Öppna https://accounts.google.com/AddSession i webbläsaren (fungerar även om du redan är inloggad på ett privat Google-konto).",
  "2. Logga in med {{primaryEmail}} och det tillfälliga lösenordet ovan.",
  "3. Välj ett nytt eget lösenord och godkänn Googles villkor.",
  "4. Efter första inloggningen kan du även lägga till kontot i Gmail-appen eller ett annat e-postprogram (ange då att det är ett Google-/Gmail-konto).",
  "",
  "Det tillfälliga lösenordet gäller i {{expiryDays}} dagar. Efter det behöver du begära ett nytt lösenord på:",
  "https://accounts.google.com/signin/recovery",
  "Ange {{primaryEmail}} och följ instruktionerna. Klicka på \"Prova ett annat sätt\" om du vill växla mellan återställnings-epost och SMS (om mobilnummer är angivet ovan).",
  "",
  "När du har loggat in når du kårens tjänster via https://mail.google.com (E-post), https://drive.google.com (Drive),",
  "https://calendar.google.com (Kalender) och https://chat.google.com (Chat), eller via respektive mobilapp.",
  "Viktigt: Om du har flera Google-konton (t.ex. ett privat Gmail-konto) behöver du alltid se till att du har valt",
  "rätt konto ({{primaryEmail}}) uppe i högra hörnet, annars kommer du inte åt kårens mejl, filer och chattar.",
  "",
  "Om du har problem, eller om Google ber dig kontakta din administratör, mejla {{adminEmail}} och tala om vilket konto det gäller ({{primaryEmail}}).",
  "",
  "Vänliga hälsningar,",
  "Sjöscoutkåren S:t Göran"
].join("\n");

KONFIG_OBJECT.WELCOME_REMINDER_SUBJECT = "Påminnelse: Kom igång med ditt konto hos Sjöscoutkåren S:t Göran ({{primaryEmail}})";
KONFIG_OBJECT.WELCOME_REMINDER_BODY = [
  "Hej {{firstName}},",
  "",
  "För ungefär en vecka sedan skapades ditt konto i Sjöscoutkåren S:t Görans e-post-, Drive-, kalender- och chattjänster",
  "(Google Workspace for Nonprofits), men vi ser att du inte har loggat in ännu.",
  "",
  "Dina uppgifter är:",
  "Konto: {{primaryEmail}}",
  "Återställnings-epost: {{recoveryEmail}}",
  "Återställnings-mobilnummer: {{recoveryPhone}}",
  "",
  "Eftersom det tillfälliga lösenordet bara gällde i {{expiryDays}} dagar har det nu slutat gälla.",
  "Så här begär du ett nytt lösenord och kommer igång (gör detta i en webbläsare):",
  "1. Gå till https://accounts.google.com/signin/recovery",
  "2. Ange din e-postadress: {{primaryEmail}}",
  "3. Följ instruktionerna för att återställa lösenordet. Klicka på \"Prova ett annat sätt\" om du vill växla mellan återställnings-epost och SMS (om mobilnummer är angivet ovan).",
  "4. När du har valt ett nytt lösenord kan du även lägga till kontot i Gmail-appen eller annat e-postprogram (välj Google-/Gmail-konto).",
  "",
  "När du har loggat in når du kårens tjänster via https://mail.google.com, https://drive.google.com, https://calendar.google.com och https://chat.google.com.",
  "Tänk på att alltid välja rätt Google-konto ({{primaryEmail}}) uppe i högra hörnet om du har flera Google-konton.",
  "",
  "Om du har problem, inte behöver kontot, eller om Google ber dig kontakta din administratör — mejla {{adminEmail}} och tala om vilket konto det gäller ({{primaryEmail}}).",
  "",
  "Vänliga hälsningar,",
  "Sjöscoutkåren S:t Göran"
].join("\n");

KONFIG_OBJECT.PASSWORD_RESET_HELP_SUBJECT = "Instruktioner för att återställa lösenordet till ditt konto ({{primaryEmail}})";
KONFIG_OBJECT.PASSWORD_RESET_HELP_BODY = [
  "Hej {{firstName}},",
  "",
  "Här kommer instruktioner för hur du återställer lösenordet och loggar in på ditt konto hos",
  "Sjöscoutkåren S:t Göran (Google Workspace for Nonprofits).",
  "",
  "Dina uppgifter är:",
  "Konto: {{primaryEmail}}",
  "Återställnings-epost: {{recoveryEmail}}",
  "Återställnings-mobilnummer: {{recoveryPhone}}",
  "",
  "Så här återställer du ditt lösenord (gör detta i en webbläsare):",
  "1. Gå till https://accounts.google.com/signin/recovery",
  "2. Ange din e-postadress: {{primaryEmail}}",
  "3. Följ instruktionerna för att välja ett nytt lösenord. Klicka på \"Prova ett annat sätt\" om du blir ombedd om ett tidigare lösenord eller vill växla mellan återställnings-epost och SMS (om mobilnummer är angivet ovan).",
  "",
  "När du har loggat in når du kårens tjänster via https://mail.google.com (E-post), https://drive.google.com (Drive),",
  "https://calendar.google.com (Kalender) och https://chat.google.com (Chat), eller via respektive mobilapp.",
  "Viktigt: Om du har flera Google-konton (t.ex. ett privat Gmail-konto) behöver du alltid se till att du har valt",
  "rätt konto ({{primaryEmail}}) uppe i högra hörnet.",
  "",
  "Om du fortfarande har problem, eller om Google ber dig kontakta din administratör, mejla {{adminEmail}} och tala om vilket konto det gäller ({{primaryEmail}}).",
  "",
  "Vänliga hälsningar,",
  "Sjöscoutkåren S:t Göran"
].join("\n");

KONFIG_OBJECT.ADMIN_PASSWORD_RESET_SUBJECT = "Ditt lösenord har återställts ({{primaryEmail}})";
KONFIG_OBJECT.ADMIN_PASSWORD_RESET_BODY = [
  "Hej {{firstName}},",
  "",
  "En administratör har återställt lösenordet för ditt konto hos Sjöscoutkåren S:t Göran (Google Workspace for Nonprofits).",
  "",
  "Dina uppgifter är:",
  "Konto: {{primaryEmail}}",
  "Återställnings-epost: {{recoveryEmail}}",
  "Återställnings-mobilnummer: {{recoveryPhone}}",
  "",
  "Ditt nya tillfälliga lösenord är: {{temporaryPassword}}",
  "",
  "Så här loggar du in (gör detta i en webbläsare):",
  "1. Öppna https://accounts.google.com/AddSession i webbläsaren (fungerar även om du redan är inloggad på ett privat Google-konto).",
  "2. Logga in med {{primaryEmail}} och det tillfälliga lösenordet ovan.",
  "3. Välj ett nytt eget lösenord när du blir ombedd.",
  "",
  "Det tillfälliga lösenordet gäller i {{expiryDays}} dagar. Efter det behöver du begära ett nytt lösenord på:",
  "https://accounts.google.com/signin/recovery",
  "Ange {{primaryEmail}} och följ instruktionerna. Klicka på \"Prova ett annat sätt\" om du vill växla mellan återställnings-epost och SMS (om mobilnummer är angivet ovan).",
  "",
  "När du har loggat in når du kårens tjänster via https://mail.google.com (E-post), https://drive.google.com (Drive),",
  "https://calendar.google.com (Kalender) och https://chat.google.com (Chat), eller via respektive mobilapp.",
  "Viktigt: Om du har flera Google-konton (t.ex. ett privat Gmail-konto) behöver du alltid se till att du har valt",
  "rätt konto ({{primaryEmail}}) uppe i högra hörnet.",
  "",
  "Om du har problem, eller inte har begärt denna återställning, mejla {{adminEmail}} och tala om vilket konto det gäller ({{primaryEmail}}).",
  "",
  "Vänliga hälsningar,",
  "Sjöscoutkåren S:t Göran"
].join("\n");

KONFIG_OBJECT.REACTIVATION_EMAIL_SUBJECT = "Välkommen tillbaka! Ditt konto har aktiverats igen ({{primaryEmail}})";
KONFIG_OBJECT.REACTIVATION_EMAIL_BODY = [
  "Hej {{firstName}},",
  "",
  "Välkommen tillbaka! Ditt konto i Sjöscoutkåren S:t Görans e-post-, Drive-, kalender- och chattjänster",
  "(Google Workspace for Nonprofits) har nu aktiverats igen.",
  "",
  "Dina uppgifter är:",
  "Konto: {{primaryEmail}}",
  "Återställnings-epost: {{recoveryEmail}}",
  "Återställnings-mobilnummer: {{recoveryPhone}}",
  "",
  "Ditt tidigare lösenord finns kvar och fungerar som vanligt.",
  "Så här loggar du in (i en webbläsare):",
  "1. Öppna https://accounts.google.com/AddSession (fungerar även om du redan är inloggad på ett privat Google-konto).",
  "2. Logga in med {{primaryEmail}} och ditt tidigare lösenord.",
  "",
  "Om du har glömt ditt lösenord kan du återställa det här:",
  "https://accounts.google.com/signin/recovery",
  "Ange {{primaryEmail}} och följ instruktionerna. Klicka på \"Prova ett annat sätt\" om du blir ombedd om ett tidigare lösenord eller vill växla mellan återställnings-epost och SMS (om mobilnummer är angivet ovan).",
  "",
  "När du har loggat in når du kårens tjänster via https://mail.google.com (E-post), https://drive.google.com (Drive),",
  "https://calendar.google.com (Kalender) och https://chat.google.com (Chat), eller via respektive mobilapp.",
  "Viktigt: Om du har flera Google-konton (t.ex. ett privat Gmail-konto) behöver du alltid se till att du har valt",
  "rätt konto ({{primaryEmail}}) uppe i högra hörnet.",
  "",
  "Om du har problem, eller om Google ber dig kontakta din administratör, mejla {{adminEmail}} och tala om vilket konto det gäller ({{primaryEmail}}).",
  "",
  "Vänliga hälsningar,",
  "Sjöscoutkåren S:t Göran"
].join("\n");

KONFIG_OBJECT.TWO_FA_EMAIL_SUBJECT = "Viktigt: Aktivera tvåstegsverifiering på ditt konto ({{primaryEmail}})";
KONFIG_OBJECT.TWO_FA_EMAIL_BODY = [
  "Hej {{firstName}},",
  "",
  "{{roleNote}}För att skydda kårens e-post, filer och medlemsuppgifter behöver du aktivera tvåstegsverifiering (tvåfaktorsinloggning / 2FA) på ditt konto hos Sjöscoutkåren S:t Göran ({{primaryEmail}}).",
  "",
  "Med tvåstegsverifiering räcker det inte att någon kommer över ditt lösenord — du bekräftar även inloggningen med din mobil (t.ex. via Google-uppmaning, autentiseringsapp som Google Authenticator, lösenordsnyckel eller SMS).",
  "",
  "Så här aktiverar du tvåstegsverifiering (tar bara några minuter, gör detta i en webbläsare):",
  "1. Öppna https://myaccount.google.com/signinoptions/twosv",
  "2. Viktigt: Kontrollera uppe i högra hörnet att rätt Google-konto är valt ({{primaryEmail}}). Om ett annat konto är valt, klicka på profilbilden och byt till (eller lägg till) {{primaryEmail}}.",
  "3. Klicka på \"Aktivera tvåstegsverifiering\" (eller \"Kom igång\") och följ stegen för att koppla din mobil eller en autentiseringsapp.",
  "4. Spara gärna några reservkoder på ett säkert ställe ifall du någon gång byter eller tappar din mobil.",
  "",
  "Om du har problem med att aktivera tvåstegsverifiering, mejla {{adminEmail}} och tala om vilket konto det gäller ({{primaryEmail}}).",
  "",
  "Vänliga hälsningar,",
  "Sjöscoutkåren S:t Göran"
].join("\n");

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
