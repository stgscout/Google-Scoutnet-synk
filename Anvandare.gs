/**
 * @author Emil Öhman <emil.ohman@scouterna.se>
 * @website https://github.com/Scouterna
 * @version 2023-01-27
 *
 * STGSCOUT: Lokal implementation av användarsynk (baserad på ScoutnetSynkLib v3.3.0)
 * med följande kåranpassningar för Sankt Görans Scoutkår (stgscout.se):
 *  1. Återställnings-epost (recoveryEmail): använder member.email om den är extern,
 *     annars member.contact_alt_email (om primär e-post i Scoutnet är @stgscout.se
 *     eller saknas). Sätter aldrig en självrefererande @stgscout.se-adress som
 *     återställningsadress.
 *  2. Vid nyskapat konto: sätter återställnings-epost, återställningsnummer,
 *     mobilnummer, changePasswordAtNextLogin=true och skickar ett svenskt
 *     välkomstmejl med tillfälligt lösenord.
 *  3. Efter 5 dagar (konfigurerbart): om användaren ännu inte har loggat in
 *     roteras det tillfälliga lösenordet så att det inte längre gäller.
 *  4. Efter 7 dagar (konfigurerbart): skickar ett påminnelsemejl en gång om
 *     användaren fortfarande aldrig har loggat in (gäller endast konton som
 *     fått välkomstmejl, aldrig gamla befintliga konton).
 *  5. Vid återaktivering av avstängt konto (Avstängda -> aktivt): skickar ett
 *     "Välkommen tillbaka"-mejl till användarens externa återställnings-epost
 *     (behåller befintligt lösenord, med återställningslänk om det är bortglömt).
 *  6. Manuella hjälpfunktioner för befintliga användare:
 *     - skickaValkomstmejlTillEjInloggadeTorrkorning() — listar vilka som skulle få mejl
 *     - skickaValkomstmejlTillEjInloggade(endastEpost) — skickar välkomstmejl + nytt 5-dagars
 *       tillfälligt lösenord till aktiva konton som aldrig loggat in
 *     - skickaLosenordsinstruktioner(epostLista) — skickar återställningsinstruktioner till
 *       en eller flera användare som glömt sitt lösenord (utan att byta lösenordet)
 *     - aterstallLosenordOchSkickaMejl(epostLista) — återställer lösenordet för en eller flera
 *       angivna användare till ett nytt 5-dagars tillfälligt lösenord och mejlar det till extern e-post
 *     - skicka2FAInstruktionerTillAdminsTorrkorning() / skicka2FAInstruktionerTillAdmins() —
 *       skickar instruktioner om att aktivera tvåstegsverifiering (2FA) till administratörer
 *       som ännu inte har 2FA aktiverat
 *     - skicka2FAInstruktionerTorrkorning(endastEpost) / skicka2FAInstruktioner(endastEpost) —
 *       skickar 2FA-instruktioner till utvalda eller alla aktiva användare utan 2FA
 *
 * Övriga delar (Grupper, Medlemslistor, Kontakter-Admin, checkKonfigIsOk)
 * fortsätter att använda uppströmsbiblioteket ScoutnetSynkLib.
 */


/**
 * Huvudfunktion för att hantera synkronisering av användarkonton med Scoutnet
 */
function synkroniseraAnvandare() {
  stgAnv_synkroniseraAnvandare_(KONFIG_OBJECT);
}


/**
 * Testfunktion för att lista alla Googlekonton som finns i underorganisationen "Scoutnet"
 */
function listaAllaGooglekonton() {
  ScoutnetSynkLib.listaAllaGooglekonton(KONFIG_OBJECT);
}


/**
 * Testfunktion för att förhandsgranska välkomst-, påminnelse- och lösenordsmejlen.
 * Skapar eller ändrar INGA konton — skickar bara ett testexempel av varje mejl
 * till angiven adress (standard: KONFIG_OBJECT.WELCOME_EMAIL_ADMIN_EMAIL).
 *
 * @param {string} [mottagareEpost] - Valfritt: e-postadress att skicka testmejlen till
 */
function testaValkomstOchPaminnelseMejl(mottagareEpost) {
  const konfig = KONFIG_OBJECT;
  const toEmail = mottagareEpost || konfig.WELCOME_EMAIL_ADMIN_EMAIL;
  if (!toEmail) {
    console.error("Ingen mottagaradress angiven och WELCOME_EMAIL_ADMIN_EMAIL saknas.");
    return;
  }

  const demoMember = {
    first_name: "Test",
    last_name: "Scout"
  };
  const demoPrimaryEmail = "test.scout@" + konfig.DOMAIN;
  const demoPhone = "+46701234567";
  const demoPassword = stgAnv_generateTemporaryPassword_(12);

  stgAnv_sendWelcomeEmail_(konfig, demoMember, demoPrimaryEmail, toEmail, demoPhone, demoPassword);
  stgAnv_sendReminderEmail_(konfig, demoMember, demoPrimaryEmail, toEmail, demoPhone);
  stgAnv_sendPasswordResetHelpEmail_(konfig, demoMember, demoPrimaryEmail, toEmail, demoPhone);
  stgAnv_sendAdminPasswordResetEmail_(konfig, demoMember, demoPrimaryEmail, toEmail, demoPhone, demoPassword);
  stgAnv_sendReactivationEmail_(konfig, demoMember, demoPrimaryEmail, toEmail, demoPhone);
  console.info("Skickade testkopior av välkomst-, påminnelse-, lösenordsinstruktions-, admin-återställnings- och återaktiveringsmejlet till %s", toEmail);
}


/**
 * Torrkörning (ändrar INGET och skickar INGA mejl):
 * Listar alla aktiva Google-konton under /Scoutnet som aldrig har loggat in
 * och visar vilken extern e-postadress som skulle få välkomstmejlet.
 *
 * @param {string|string[]} [endastEpost] - Valfritt: filtrera till en eller flera @stgscout.se-adresser
 */
function skickaValkomstmejlTillEjInloggadeTorrkorning(endastEpost) {
  return stgAnv_skickaValkomstTillBefintligaEjInloggade_(KONFIG_OBJECT, endastEpost, true);
}


/**
 * Skickar välkomstmejl (med ett nytt tillfälligt lösenord som gäller i 5 dagar)
 * till befintliga aktiva Google-konton under /Scoutnet som aldrig har loggat in.
 *
 * Kör gärna skickaValkomstmejlTillEjInloggadeTorrkorning() först för att se listan!
 *
 * - Utan argument: skickar till alla aktiva konton som aldrig loggat in och ännu inte
 *   har fått något välkomstmejl.
 * - Med argument (t.ex. "fornamn.efternamn@stgscout.se" eller kommaseparerad lista):
 *   skickar endast till angivna aktiva konton som aldrig loggat in (även om de tidigare
 *   fått ett välkomstmejl vars tillfälliga lösenord löpt ut).
 *
 * Automatisk 5-dagars lösenordsutgång och 7-dagars påminnelse aktiveras automatiskt
 * för varje konto som får välkomstmejlet.
 *
 * @param {string|string[]} [endastEpost] - Valfritt: en eller flera @stgscout.se-adresser
 */
function skickaValkomstmejlTillEjInloggade(endastEpost) {
  return stgAnv_skickaValkomstTillBefintligaEjInloggade_(KONFIG_OBJECT, endastEpost, false);
}


/**
 * Skickar instruktioner för att återställa lösenord ("Glömt lösenordet?")
 * till en eller flera befintliga användare som glömt sitt lösenord.
 *
 * Uppdaterar återställnings-epost/mobilnummer från Scoutnet om det behövs
 * (med fallback till alternativ e-post om primär är @stgscout.se), men ändrar
 * INTE användarens befintliga lösenord.
 *
 * Exempel:
 *   skickaLosenordsinstruktioner("fornamn.efternamn@stgscout.se")
 *   skickaLosenordsinstruktioner("anna.a@stgscout.se, bertil.b@stgscout.se")
 *
 * @param {string|string[]} epostLista - En eller flera @stgscout.se-adresser (sträng eller lista)
 */
function skickaLosenordsinstruktioner(epostLista) {
  return stgAnv_skickaLosenordsinstruktioner_(KONFIG_OBJECT, epostLista);
}


/**
 * Återställer lösenordet för en eller flera angivna befintliga användare till ett nytt
 * tillfälligt lösenord (gäller i 5 dagar, changePasswordAtNextLogin=true) och mejlar
 * uppgifterna till användarens externa återställnings-epost.
 *
 * Säkerhetsspärrar:
 * - Kräver alltid explicit angiven @stgscout.se-adress (kör aldrig massutskick).
 * - Vägrar återställa lösenordet om kontot saknar en giltig extern e-postadress
 *   (så ingen riskerar att låsas ute utan att kunna få det nya lösenordet).
 * - Uppdaterar recoveryEmail/recoveryPhone från Scoutnet samtidigt.
 * - Om användaren inte har loggat in efter 5 dagar roterar den nattliga synken
 *   automatiskt bort det tillfälliga lösenordet.
 *
 * Exempel:
 *   aterstallLosenordOchSkickaMejl("fornamn.efternamn@stgscout.se")
 *   aterstallLosenordOchSkickaMejl("anna.a@stgscout.se, bertil.b@stgscout.se")
 *
 * @param {string|string[]} epostLista - En eller flera @stgscout.se-adresser (sträng eller lista)
 */
function aterstallLosenordOchSkickaMejl(epostLista) {
  return stgAnv_aterstallLosenordOchSkickaMejl_(KONFIG_OBJECT, epostLista);
}


/**
 * Testfunktion för att förhandsgranska 2FA-mejlet (tvåstegsverifiering).
 * Ändrar inget — skickar ett testexempel (med administratörstexten) till angiven
 * adress (standard: KONFIG_OBJECT.WELCOME_EMAIL_ADMIN_EMAIL).
 *
 * @param {string} [mottagareEpost]
 */
function testa2FAMejl(mottagareEpost) {
  const konfig = KONFIG_OBJECT;
  const toEmail = mottagareEpost || konfig.WELCOME_EMAIL_ADMIN_EMAIL;
  if (!toEmail) {
    console.error("Ingen mottagaradress angiven och WELCOME_EMAIL_ADMIN_EMAIL saknas.");
    return;
  }

  const demoMember = { first_name: "Test", last_name: "Admin" };
  stgAnv_send2FAInstructionsEmail_(konfig, demoMember, toEmail, "", true);
  console.info("Skickade testkopia av 2FA-mejlet till %s", toEmail);
}


/**
 * Torrkörning (skickar INGA mejl):
 * Listar alla aktiva Google Workspace-administratörer i hela domänen som saknar
 * tvåstegsverifiering (isEnrolledIn2Sv === false).
 */
function skicka2FAInstruktionerTillAdminsTorrkorning() {
  return stgAnv_skicka2FAInstruktioner_(KONFIG_OBJECT, { onlyAdmins: true, dryRun: true });
}


/**
 * Skickar instruktioner för att aktivera tvåstegsverifiering (2FA) till alla aktiva
 * Google Workspace-administratörer i domänen som ännu inte har 2FA aktiverat.
 * Kör gärna skicka2FAInstruktionerTillAdminsTorrkorning() först!
 */
function skicka2FAInstruktionerTillAdmins() {
  return stgAnv_skicka2FAInstruktioner_(KONFIG_OBJECT, { onlyAdmins: true, dryRun: false });
}


/**
 * Torrkörning (skickar INGA mejl):
 * Listar aktiva konton i domänen som saknar tvåstegsverifiering (2FA).
 * Utan argument listas alla aktiva användare som loggat in minst en gång och saknar 2FA.
 *
 * @param {string|string[]} [endastEpost] - Valfritt: en eller flera @stgscout.se-adresser
 */
function skicka2FAInstruktionerTorrkorning(endastEpost) {
  return stgAnv_skicka2FAInstruktioner_(KONFIG_OBJECT, { onlyAdmins: false, filterEmails: endastEpost, dryRun: true });
}


/**
 * Skickar instruktioner för att aktivera tvåstegsverifiering (2FA) till aktiva
 * konton som ännu inte har 2FA aktiverat.
 *
 * - Med argument (t.ex. "fornamn.efternamn@stgscout.se" eller kommaseparerad lista):
 *   skickar endast till de angivna kontona (om de saknar 2FA).
 * - Utan argument: skickar till alla aktiva användare i domänen som har loggat in
 *   minst en gång men saknar 2FA.
 *
 * Mejlet skickas till användarens @stgscout.se-adress med kopia (CC) till extern
 * återställnings-epost om sådan finns.
 *
 * @param {string|string[]} [endastEpost] - Valfritt: en eller flera @stgscout.se-adresser
 */
function skicka2FAInstruktioner(endastEpost) {
  return stgAnv_skicka2FAInstruktioner_(KONFIG_OBJECT, { onlyAdmins: false, filterEmails: endastEpost, dryRun: false });
}


// ============================================================================
// Huvudflöde för lokal användarsynkronisering
// ============================================================================

/**
 * Synkroniserar användarkonton i Google Workspace mot Scoutnet.
 *
 * @param {Object} konfig - Kårens konfigurationsobjekt (KONFIG_OBJECT)
 */
function stgAnv_synkroniseraAnvandare_(konfig) {
  let allMembers;
  if ("group" === konfig.ORGANISATION_TYPE) {
    allMembers = stgAnv_fetchScoutnetMembers_(konfig, true, false);
    console.info("Antal medlemmar i kåren " + allMembers.length);
  }

  const useraccounts = stgAnv_getGoogleAccounts_(konfig);

  const defaultUserAvatar = stgAnv_getByteArrayOfDefaultImage_(konfig);
  const defaultUserAvatarId = stgAnv_getAvatarId_(defaultUserAvatar);

  const membersProcessed = [];

  for (let p = 0; p < konfig.USER_ACCOUNT_CONFIG.length; p++) {
    const scoutnetListId = konfig.USER_ACCOUNT_CONFIG[p].scoutnetListId;
    let orgUnitPath = konfig.DEFAULT_ORG_UNIT_PATH;

    if (konfig.USER_ACCOUNT_CONFIG[p].orgUnitPath) {
      orgUnitPath = orgUnitPath + "/" + konfig.USER_ACCOUNT_CONFIG[p].orgUnitPath;
    }

    console.info("----------------------------------");
    console.info("orgUnitPath = %s", orgUnitPath);
    console.info("Beskrivning: %s", konfig.USER_ACCOUNT_CONFIG[p].description);

    stgAnv_createSuborganisationIfNeeded_(orgUnitPath);

    let membersInAList;
    if (scoutnetListId) {
      membersInAList = stgAnv_fetchScoutnetMembersMultipleMailinglists_(konfig, scoutnetListId, true);
    }
    else if ("group" === konfig.ORGANISATION_TYPE) {
      membersInAList = stgAnv_getScoutleaders_(allMembers);
    }
    console.info("Antal personer för denna typ av användarkonto = " + membersInAList.length);
    console.info("----------------------------------");

    for (let i = 0; i < membersInAList.length; i++) {
      if (membersProcessed.find(o => o === membersInAList[i].member_no)) {
        continue;
      }

      console.log("**************");
      console.log("Användaren ska processas: " + membersInAList[i].first_name + " " + membersInAList[i].last_name);
      membersProcessed.push(membersInAList[i].member_no);

      let obj = null;
      if ("group" === konfig.ORGANISATION_TYPE) {
        obj = allMembers.find(m => m.member_no === membersInAList[i].member_no);
      }
      else {
        obj = membersInAList[i];
      }

      if (!obj) {
        console.error("Användaren " + membersInAList[i].first_name + " " + membersInAList[i].last_name + " finns inte i Scoutnet eller så saknas det behörighet för att se användare. Kontrollera medlemslistan.");
        console.error("Hoppar över användaren.");
        continue;
      }

      const googleUserAccount = useraccounts.find(
        u => u.externalIds !== undefined && u.externalIds.some(extid => extid.type === "organization" && extid.value === obj.member_no)
      );

      if (googleUserAccount) {
        const ia = useraccounts.length;
        const indexOfList = useraccounts.findIndex(v => v.id === googleUserAccount.id);
        useraccounts.splice(indexOfList, indexOfList >= 0 ? 1 : 0);
        const ib = useraccounts.length;
        console.log("Hittade Googleanvändaren %s, id=%s ", googleUserAccount.name.fullName, googleUserAccount.id);
        console.log("Antal Google-konton innan: %d, efter: %d", ia, ib);
        stgAnv_updateAccount_(konfig, obj, googleUserAccount, orgUnitPath, defaultUserAvatar, defaultUserAvatarId);
      }
      else {
        stgAnv_createAccount_(konfig, obj, orgUnitPath);
      }
    }
  }

  console.info("********************");
  console.info("Googlekonton som är eller ska vara avstängda: %s", useraccounts.length);

  for (let i = 0; i < useraccounts.length; i++) {
    stgAnv_suspendAccount_(konfig, useraccounts[i]);
  }
}


// ============================================================================
// Återställnings-epost, lösenord, nyckelord och mejlutskick
// ============================================================================

/**
 * Kontrollerar om en e-postadress tillhör kårens egen domän (t.ex. @stgscout.se).
 *
 * @param {Object} konfig
 * @param {string} email
 * @returns {boolean}
 */
function stgAnv_isOwnDomainEmail_(konfig, email) {
  if (!email) {
    return false;
  }
  const clean = String(email).trim().toLowerCase();
  const domainSuffix = "@" + String(konfig.DOMAIN || "").trim().toLowerCase();
  return domainSuffix.length > 1 && clean.endsWith(domainSuffix);
}


/**
 * Bestämmer vilken extern e-postadress som ska användas som återställningsadress.
 *
 * Prioritet:
 *  1. member.email om den är en giltig extern adress (inte @DOMAIN)
 *  2. member.contact_alt_email om den är en giltig extern adress (inte @DOMAIN)
 *  3. Befintlig extern återställningsadress på Google-kontot (så manuellt satta
 *     externa adresser inte raderas om Scoutnet saknar extern adress)
 *  4. Tom sträng "" (rensar ev. självrefererande @DOMAIN-adress)
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} [currentRecoveryEmail]
 * @returns {string}
 */
function stgAnv_resolveRecoveryEmail_(konfig, member, currentRecoveryEmail) {
  const primary = (member && member.email ? String(member.email) : "").trim().toLowerCase();
  const alt = (member && member.contact_alt_email ? String(member.contact_alt_email) : "").trim().toLowerCase();
  const current = (currentRecoveryEmail ? String(currentRecoveryEmail) : "").trim().toLowerCase();

  if (primary && stgAnv_checkIfEmail_(primary) && !stgAnv_isOwnDomainEmail_(konfig, primary)) {
    return primary;
  }
  if (alt && stgAnv_checkIfEmail_(alt) && !stgAnv_isOwnDomainEmail_(konfig, alt)) {
    return alt;
  }
  if (current && stgAnv_checkIfEmail_(current) && !stgAnv_isOwnDomainEmail_(konfig, current)) {
    return current;
  }
  return "";
}


/**
 * Genererar ett lättläst men starkt tillfälligt lösenord (minst versal, gemen och siffra).
 * Undviker lättförväxlade tecken (0/O/o, 1/l/I).
 *
 * @param {number} [length=12]
 * @returns {string}
 */
function stgAnv_generateTemporaryPassword_(length) {
  const targetLen = Math.max(10, length || 12);
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const all = upper + lower + digits;

  const chars = [
    upper.charAt(Math.floor(Math.random() * upper.length)),
    lower.charAt(Math.floor(Math.random() * lower.length)),
    digits.charAt(Math.floor(Math.random() * digits.length))
  ];

  while (chars.length < targetLen) {
    chars.push(all.charAt(Math.floor(Math.random() * all.length)));
  }

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}


/**
 * Läser ett eget custom-nyckelord från Google-användarens keywords-lista.
 *
 * @param {Object} useraccount
 * @param {string} customType
 * @returns {string}
 */
function stgAnv_getCustomKeyword_(useraccount, customType) {
  if (!useraccount || !Array.isArray(useraccount.keywords)) {
    return "";
  }
  const match = useraccount.keywords.find(k => k.type === "custom" && k.customType === customType);
  return match && match.value !== undefined ? String(match.value) : "";
}


/**
 * Slår samman uppdateringar med befintliga keywords utan att radera andra custom-nyckelord
 * (t.ex. så att avatar_updated inte raderar welcome_email_sent eller reminder_email_sent).
 *
 * @param {Object[]|undefined} existingKeywords
 * @param {Object} updates - Nyckel/värde-par där nyckel är customType
 * @returns {Object[]}
 */
function stgAnv_mergeCustomKeywords_(existingKeywords, updates) {
  const result = [];
  const existing = Array.isArray(existingKeywords) ? existingKeywords : [];
  const updateKeys = Object.keys(updates);

  for (let i = 0; i < existing.length; i++) {
    const kw = existing[i];
    if (kw.type === "custom" && updateKeys.includes(kw.customType)) {
      continue;
    }
    result.push(kw);
  }

  for (let i = 0; i < updateKeys.length; i++) {
    const key = updateKeys[i];
    result.push({
      type: "custom",
      customType: key,
      value: String(updates[key])
    });
  }

  return result;
}


/**
 * Kontrollerar om användaren aldrig har loggat in på sitt Google-konto.
 *
 * @param {Object} useraccount
 * @returns {boolean}
 */
function stgAnv_hasNeverLoggedIn_(useraccount) {
  return !useraccount || !useraccount.lastLoginTime || String(useraccount.lastLoginTime).startsWith("1970-01-01");
}


/**
 * Kontrollerar om användaren har loggat in efter en angiven tidpunkt (ms).
 *
 * @param {Object} useraccount
 * @param {number} sinceMs
 * @returns {boolean}
 */
function stgAnv_hasLoggedInSince_(useraccount, sinceMs) {
  if (stgAnv_hasNeverLoggedIn_(useraccount) || isNaN(sinceMs)) {
    return false;
  }
  const lastLoginMs = Date.parse(useraccount.lastLoginTime);
  return !isNaN(lastLoginMs) && lastLoginMs > sinceMs;
}


/**
 * Ersätter alla förekomster av {{placeholder}} i en mallsträng.
 *
 * @param {string} template
 * @param {Object} vars
 * @returns {string}
 */
function stgAnv_renderTemplate_(template, vars) {
  let out = String(template || "");
  const keys = Object.keys(vars);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const token = "{{" + key + "}}";
    out = out.split(token).join(vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : "");
  }
  return out;
}


/**
 * Bygger e-postinställningar (avsändarnamn, from-alias, replyTo, bcc) för GmailApp.sendEmail.
 *
 * @param {Object} konfig
 * @returns {Object}
 */
function stgAnv_buildEmailOptions_(konfig) {
  const emailOptions = {};

  if (konfig.WELCOME_EMAIL_SENDER_NAME) {
    emailOptions.name = konfig.WELCOME_EMAIL_SENDER_NAME;
  }
  if (konfig.WELCOME_EMAIL_REPLY_TO) {
    emailOptions.replyTo = konfig.WELCOME_EMAIL_REPLY_TO;
  }
  if (konfig.WELCOME_EMAIL_BCC) {
    emailOptions.bcc = konfig.WELCOME_EMAIL_BCC;
  }
  if (konfig.WELCOME_EMAIL_SENDER_FROM) {
    const allowed = stgAnv_getAllowedFromEmailAdresses_();
    if (allowed.includes(konfig.WELCOME_EMAIL_SENDER_FROM)) {
      emailOptions.from = konfig.WELCOME_EMAIL_SENDER_FROM;
    }
    else {
      console.error("Angiven WELCOME_EMAIL_SENDER_FROM (%s) finns inte som godkänt alias i Gmail; använder standardavsändare.", konfig.WELCOME_EMAIL_SENDER_FROM);
    }
  }

  return emailOptions;
}


/**
 * Returnerar godkända avsändaradresser (alias + aktivt skriptkonto) i Gmail.
 *
 * @returns {string[]}
 */
function stgAnv_getAllowedFromEmailAdresses_() {
  const aliases = GmailApp.getAliases();
  const myEmail = Session.getEffectiveUser().getEmail();
  aliases.push(myEmail);
  return aliases;
}


/**
 * Läser en inställning eller mejlmall hierarkiskt:
 *   1. KONFIG_OBJECT (Konfiguration.gs) om angiven där
 *   2. MEJL_MALLAR (Mejl_mallar.gs) som delbar standard
 *   3. fallback
 *
 * @param {Object} konfig
 * @param {string} key
 * @param {*} [fallback]
 * @returns {*}
 */
function stgAnv_getSetting_(konfig, key, fallback) {
  if (konfig && konfig[key] !== undefined && konfig[key] !== null) {
    return konfig[key];
  }
  if (typeof MEJL_MALLAR !== "undefined" && MEJL_MALLAR && MEJL_MALLAR[key] !== undefined) {
    return MEJL_MALLAR[key];
  }
  return fallback;
}


/**
 * Returnerar kårens visningsnamn för mejlmallar ({{groupName}}).
 *
 * @param {Object} konfig
 * @returns {string}
 */
function stgAnv_getGroupName_(konfig) {
  return stgAnv_getSetting_(konfig, "WELCOME_EMAIL_SENDER_NAME", "") ||
    stgAnv_getSetting_(konfig, "GROUP_NAME", "") ||
    (konfig && konfig.DOMAIN ? konfig.DOMAIN : "");
}


/**
 * Returnerar giltighetstid för tillfälligt lösenord i dagar och timmar.
 * Stöder både WELCOME_EMAIL_PASSWORD_EXPIRY_DAYS (standard: 5 dagar)
 * och äldre WELCOME_EMAIL_PASSWORD_EXPIRY_HOURS.
 *
 * @param {Object} konfig
 * @returns {{days: number, hours: number}}
 */
function stgAnv_getPasswordExpiry_(konfig) {
  const daysVal = stgAnv_getSetting_(konfig, "WELCOME_EMAIL_PASSWORD_EXPIRY_DAYS", undefined);
  if (daysVal !== undefined && Number(daysVal) > 0) {
    const days = Number(daysVal);
    return { days: days, hours: days * 24 };
  }
  const hoursVal = stgAnv_getSetting_(konfig, "WELCOME_EMAIL_PASSWORD_EXPIRY_HOURS", undefined);
  if (hoursVal !== undefined && Number(hoursVal) > 0) {
    const hours = Number(hoursVal);
    return { days: Math.round((hours / 24) * 10) / 10, hours: hours };
  }
  return { days: 5, hours: 120 };
}


/**
 * Skickar välkomstmejl vid nyskapat eller ej ännu inloggat Google-konto.
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} primaryEmail
 * @param {string} recoveryEmail
 * @param {string} recoveryPhone
 * @param {string} temporaryPassword
 * @returns {boolean} - true om mejlet skickades
 */
function stgAnv_sendWelcomeEmail_(konfig, member, primaryEmail, recoveryEmail, recoveryPhone, temporaryPassword) {
  const expiry = stgAnv_getPasswordExpiry_(konfig);
  const vars = {
    firstName: member.first_name || "",
    lastName: member.last_name || "",
    fullName: ((member.first_name || "") + " " + (member.last_name || "")).trim(),
    primaryEmail: primaryEmail,
    recoveryEmail: recoveryEmail,
    recoveryPhone: recoveryPhone || "(saknas i Scoutnet)",
    temporaryPassword: temporaryPassword,
    expiryDays: expiry.days,
    expiryHours: expiry.hours,
    domain: konfig.DOMAIN,
    groupName: stgAnv_getGroupName_(konfig),
    adminEmail: stgAnv_getSetting_(konfig, "WELCOME_EMAIL_ADMIN_EMAIL", "") || ("admin@" + konfig.DOMAIN)
  };

  const subject = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "WELCOME_EMAIL_SUBJECT", ""), vars);
  const body = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "WELCOME_EMAIL_BODY", ""), vars);
  const emailOptions = stgAnv_buildEmailOptions_(konfig);

  try {
    GmailApp.sendEmail(recoveryEmail, subject, body, emailOptions);
    console.info("Välkomstmejl skickat till %s för konto %s", recoveryEmail, primaryEmail);
    return true;
  }
  catch (err) {
    console.error("Misslyckades att skicka välkomstmejl till %s för konto %s: %s", recoveryEmail, primaryEmail, err.message);
    return false;
  }
}


/**
 * Skickar påminnelsemejl om användaren fortfarande inte loggat in efter en vecka.
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} primaryEmail
 * @param {string} recoveryEmail
 * @param {string} recoveryPhone
 * @returns {boolean} - true om mejlet skickades
 */
function stgAnv_sendReminderEmail_(konfig, member, primaryEmail, recoveryEmail, recoveryPhone) {
  const expiry = stgAnv_getPasswordExpiry_(konfig);
  const vars = {
    firstName: member.first_name || "",
    lastName: member.last_name || "",
    fullName: ((member.first_name || "") + " " + (member.last_name || "")).trim(),
    primaryEmail: primaryEmail,
    recoveryEmail: recoveryEmail,
    recoveryPhone: recoveryPhone || "(saknas i Scoutnet)",
    expiryDays: expiry.days,
    expiryHours: expiry.hours,
    domain: konfig.DOMAIN,
    groupName: stgAnv_getGroupName_(konfig),
    adminEmail: stgAnv_getSetting_(konfig, "WELCOME_EMAIL_ADMIN_EMAIL", "") || ("admin@" + konfig.DOMAIN)
  };

  const subject = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "WELCOME_REMINDER_SUBJECT", ""), vars);
  const body = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "WELCOME_REMINDER_BODY", ""), vars);
  const emailOptions = stgAnv_buildEmailOptions_(konfig);

  try {
    GmailApp.sendEmail(recoveryEmail, subject, body, emailOptions);
    console.info("Påminnelsemejl skickat till %s för konto %s", recoveryEmail, primaryEmail);
    return true;
  }
  catch (err) {
    console.error("Misslyckades att skicka påminnelsemejl till %s för konto %s: %s", recoveryEmail, primaryEmail, err.message);
    return false;
  }
}


/**
 * Skickar instruktioner för lösenordsåterställning till användare som glömt sitt lösenord.
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} primaryEmail
 * @param {string} recoveryEmail
 * @param {string} recoveryPhone
 * @returns {boolean} - true om mejlet skickades
 */
function stgAnv_sendPasswordResetHelpEmail_(konfig, member, primaryEmail, recoveryEmail, recoveryPhone) {
  const expiry = stgAnv_getPasswordExpiry_(konfig);
  const vars = {
    firstName: member.first_name || "",
    lastName: member.last_name || "",
    fullName: ((member.first_name || "") + " " + (member.last_name || "")).trim(),
    primaryEmail: primaryEmail,
    recoveryEmail: recoveryEmail,
    recoveryPhone: recoveryPhone || "(saknas i Scoutnet)",
    expiryDays: expiry.days,
    expiryHours: expiry.hours,
    domain: konfig.DOMAIN,
    groupName: stgAnv_getGroupName_(konfig),
    adminEmail: stgAnv_getSetting_(konfig, "WELCOME_EMAIL_ADMIN_EMAIL", "") || ("admin@" + konfig.DOMAIN)
  };

  const subject = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "PASSWORD_RESET_HELP_SUBJECT", ""), vars);
  const body = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "PASSWORD_RESET_HELP_BODY", ""), vars);
  const emailOptions = stgAnv_buildEmailOptions_(konfig);

  try {
    GmailApp.sendEmail(recoveryEmail, subject, body, emailOptions);
    console.info("Lösenordsinstruktioner skickade till %s för konto %s", recoveryEmail, primaryEmail);
    return true;
  }
  catch (err) {
    console.error("Misslyckades att skicka lösenordsinstruktioner till %s för konto %s: %s", recoveryEmail, primaryEmail, err.message);
    return false;
  }
}


/**
 * Normaliserar en sträng (kommaseparerad) eller array med e-postadresser till en gemen lista.
 *
 * @param {string|string[]|undefined} input
 * @returns {string[]}
 */
function stgAnv_parseEmailFilter_(input) {
  if (!input) {
    return [];
  }
  const rawList = Array.isArray(input) ? input : String(input).split(/[,\n;]+/);
  return rawList
    .map(s => String(s || "").trim().toLowerCase())
    .filter(Boolean);
}


/**
 * Hämtar Scoutnet-medlemsnummer (externalId av typen organization) från ett Google-konto.
 *
 * @param {Object} useraccount
 * @returns {string}
 */
function stgAnv_getMemberNoFromGoogleUser_(useraccount) {
  if (!useraccount || !Array.isArray(useraccount.externalIds)) {
    return "";
  }
  const orgId = useraccount.externalIds.find(e => e.type === "organization");
  return orgId && orgId.value ? String(orgId.value).trim() : "";
}


/**
 * Returnerar kontots skapandedatum som ÅÅÅÅ-MM-DD (eller "(okänt)" om det saknas).
 *
 * @param {Object} useraccount
 * @returns {string}
 */
function stgAnv_formatCreationDate_(useraccount) {
  if (!useraccount || !useraccount.creationTime) {
    return "(okänt)";
  }
  const str = String(useraccount.creationTime);
  return str.length >= 10 ? str.substring(0, 10) : str;
}


/**
 * Skickar (eller torrkör) välkomstmejl + nytt tillfälligt 5-dagars lösenord till
 * befintliga aktiva konton under /Scoutnet som aldrig har loggat in.
 * Resultatet sorteras med nyast skapade konton överst.
 *
 * @param {Object} konfig
 * @param {string|string[]} [endastEpostEllerDatum] - Valfritt: e-postadress(er) eller startdatum "ÅÅÅÅ-MM-DD"
 * @param {boolean} dryRun
 * @returns {{sent: string[], sentDetails: Object[], skipped: string[], missingEmail: string[], missingEmailDetails: Object[]}}
 */
function stgAnv_skickaValkomstTillBefintligaEjInloggade_(konfig, endastEpostEllerDatum, dryRun) {
  let createdSinceDate = "";
  let filterEmails = [];
  if (typeof endastEpostEllerDatum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(endastEpostEllerDatum.trim())) {
    createdSinceDate = endastEpostEllerDatum.trim();
  }
  else {
    filterEmails = stgAnv_parseEmailFilter_(endastEpostEllerDatum);
  }
  const explicitTarget = filterEmails.length > 0;

  const allMembers = "group" === konfig.ORGANISATION_TYPE
    ? stgAnv_fetchScoutnetMembers_(konfig, true, false)
    : [];
  const membersByNo = {};
  for (let i = 0; i < allMembers.length; i++) {
    membersByNo[allMembers[i].member_no] = allMembers[i];
  }

  const useraccounts = stgAnv_getGoogleAccounts_(konfig);
  // Sortera nyast skapade konto överst
  useraccounts.sort((a, b) => (Date.parse(b && b.creationTime ? b.creationTime : "") || 0) - (Date.parse(a && a.creationTime ? a.creationTime : "") || 0));

  const summary = {
    sent: [],
    sentDetails: [],
    skipped: [],
    missingEmail: [],
    missingEmailDetails: []
  };

  console.info(
    "%s: Välkomstmejl till aldrig inloggade%s",
    dryRun ? "=== TORRKÖRNING" : "=== SKICKAR",
    createdSinceDate ? " (skapade fr.o.m. " + createdSinceDate + ") ===" : " ==="
  );

  for (let i = 0; i < useraccounts.length; i++) {
    const u = useraccounts[i];
    const primaryEmail = (u.primaryEmail || "").toLowerCase();
    const createdDate = stgAnv_formatCreationDate_(u);

    if (explicitTarget && !filterEmails.includes(primaryEmail)) {
      continue;
    }
    if (createdSinceDate && (createdDate === "(okänt)" || createdDate < createdSinceDate)) {
      continue;
    }
    if (u.suspended) {
      if (explicitTarget) {
        console.warn("Hoppar över %s [skapad %s] — kontot är avstängt.", u.primaryEmail, createdDate);
        summary.skipped.push(u.primaryEmail);
      }
      continue;
    }
    if (!stgAnv_hasNeverLoggedIn_(u)) {
      if (explicitTarget) {
        console.warn("Hoppar över %s [skapad %s] — användaren har redan loggat in (%s). Använd skickaLosenordsinstruktioner() i stället.", u.primaryEmail, createdDate, u.lastLoginTime);
        summary.skipped.push(u.primaryEmail);
      }
      continue;
    }

    const alreadySentWelcome = stgAnv_getCustomKeyword_(u, "welcome_email_sent");
    if (!explicitTarget && alreadySentWelcome) {
      console.log("Hoppar över %s [skapad %s] — välkomstmejl redan skickat (%s).", u.primaryEmail, createdDate, alreadySentWelcome);
      summary.skipped.push(u.primaryEmail);
      continue;
    }

    const memberNo = stgAnv_getMemberNoFromGoogleUser_(u);
    const member = (memberNo && membersByNo[memberNo]) || {
      first_name: u.name ? u.name.givenName : "",
      last_name: u.name ? u.name.familyName : "",
      email: "",
      contact_alt_email: "",
      contact_mobile_phone: ""
    };

    const recoveryEmail = stgAnv_resolveRecoveryEmail_(konfig, member, u.recoveryEmail);
    const phnum = stgAnv_intPhoneNumber_(member.contact_mobile_phone);
    const phnumRecovery = stgAnv_validatePhonenumberForE164_(phnum) ? phnum : (u.recoveryPhone || "");
    const detail = {
      email: u.primaryEmail,
      created: createdDate,
      recoveryEmail: recoveryEmail,
      orgUnitPath: u.orgUnitPath || ""
    };

    if (!recoveryEmail) {
      console.warn("SAKNAR extern e-post för %s [skapad %s] (%s %s) — kan inte skicka välkomstmejl.", u.primaryEmail, createdDate, member.first_name, member.last_name);
      summary.missingEmail.push(u.primaryEmail);
      summary.missingEmailDetails.push(detail);
      continue;
    }

    if (dryRun) {
      console.info("[TORRKÖRNING] %s  %s → %s (mobil: %s)", createdDate, u.primaryEmail, recoveryEmail, phnumRecovery || "(saknas)");
      summary.sent.push(u.primaryEmail);
      summary.sentDetails.push(detail);
      continue;
    }

    const temporaryPassword = stgAnv_generateTemporaryPassword_(12);
    const patch = {
      password: temporaryPassword,
      changePasswordAtNextLogin: true,
      recoveryEmail: recoveryEmail
    };
    if (phnumRecovery) {
      patch.recoveryPhone = phnumRecovery;
    }

    try {
      AdminDirectory.Users.update(patch, u.primaryEmail);
    }
    catch (err) {
      console.error("Kunde inte uppdatera lösenord/återställningsuppgifter för %s: %s", u.primaryEmail, err.message);
      summary.skipped.push(u.primaryEmail);
      continue;
    }

    const sent = stgAnv_sendWelcomeEmail_(konfig, member, u.primaryEmail, recoveryEmail, phnumRecovery, temporaryPassword);
    if (sent) {
      const nowIso = new Date().toISOString();
      const keywords = stgAnv_mergeCustomKeywords_(u.keywords, {
        welcome_email_sent: nowIso,
        initial_password_state: "active",
        reminder_email_sent: ""
      });
      try {
        AdminDirectory.Users.update({ keywords: keywords }, u.primaryEmail);
      }
      catch (err) {
        console.error("Kunde inte spara welcome_email_sent-nyckelord på %s: %s", u.primaryEmail, err.message);
      }
      summary.sent.push(u.primaryEmail);
      summary.sentDetails.push(detail);
    }
    else {
      summary.skipped.push(u.primaryEmail);
    }
  }

  console.info("Klart! %s: %d, hoppade över: %d, saknar extern e-post: %d", dryRun ? "Skulle skicka" : "Skickade", summary.sent.length, summary.skipped.length, summary.missingEmail.length);
  return summary;
}


/**
 * Skickar instruktioner för lösenordsåterställning till angivna @stgscout.se-konton.
 *
 * @param {Object} konfig
 * @param {string|string[]} epostLista
 * @returns {{sent: string[], notFound: string[], missingEmail: string[]}}
 */
function stgAnv_skickaLosenordsinstruktioner_(konfig, epostLista) {
  const targets = stgAnv_parseEmailFilter_(epostLista);
  const summary = { sent: [], notFound: [], missingEmail: [] };

  if (targets.length === 0) {
    console.error("Ange minst en @%s-adress, t.ex. skickaLosenordsinstruktioner(\"fornamn.efternamn@%s\").", konfig.DOMAIN, konfig.DOMAIN);
    return summary;
  }

  const allMembers = "group" === konfig.ORGANISATION_TYPE
    ? stgAnv_fetchScoutnetMembers_(konfig, true, false)
    : [];
  const membersByNo = {};
  for (let i = 0; i < allMembers.length; i++) {
    membersByNo[allMembers[i].member_no] = allMembers[i];
  }

  for (let i = 0; i < targets.length; i++) {
    const targetEmail = targets[i];
    let u;
    try {
      u = AdminDirectory.Users.get(targetEmail);
    }
    catch (err) {
      console.error("Hittade inget Google-konto för %s: %s", targetEmail, err.message);
      summary.notFound.push(targetEmail);
      continue;
    }

    if (u.suspended) {
      console.warn("Kontot %s är avstängt — skickar inte lösenordsinstruktioner.", u.primaryEmail);
      summary.notFound.push(u.primaryEmail);
      continue;
    }

    const memberNo = stgAnv_getMemberNoFromGoogleUser_(u);
    const member = (memberNo && membersByNo[memberNo]) || {
      first_name: u.name ? u.name.givenName : "",
      last_name: u.name ? u.name.familyName : "",
      email: "",
      contact_alt_email: "",
      contact_mobile_phone: ""
    };

    const recoveryEmail = stgAnv_resolveRecoveryEmail_(konfig, member, u.recoveryEmail);
    const phnum = stgAnv_intPhoneNumber_(member.contact_mobile_phone);
    const phnumRecovery = stgAnv_validatePhonenumberForE164_(phnum) ? phnum : (u.recoveryPhone || "");

    if (!recoveryEmail) {
      console.warn("SAKNAR extern e-post för %s — kan inte skicka lösenordsinstruktioner.", u.primaryEmail);
      summary.missingEmail.push(u.primaryEmail);
      continue;
    }

    // Se till att återställningsuppgifterna är uppdaterade i Google så "Glömt lösenordet?" fungerar
    const patch = {};
    if ((u.recoveryEmail || "").trim().toLowerCase() !== recoveryEmail) {
      patch.recoveryEmail = recoveryEmail;
    }
    if (phnumRecovery && u.recoveryPhone !== phnumRecovery) {
      patch.recoveryPhone = phnumRecovery;
    }
    if (Object.keys(patch).length > 0) {
      try {
        AdminDirectory.Users.update(patch, u.primaryEmail);
        console.info("Uppdaterade återställningsuppgifter på %s före utskick.", u.primaryEmail);
      }
      catch (err) {
        console.error("Kunde inte uppdatera återställningsuppgifter på %s: %s", u.primaryEmail, err.message);
      }
    }

    const sent = stgAnv_sendPasswordResetHelpEmail_(konfig, member, u.primaryEmail, recoveryEmail, phnumRecovery);
    if (sent) {
      summary.sent.push(u.primaryEmail);
    }
  }

  console.info("Klart! Skickade lösenordsinstruktioner: %d, ej hittade/avstängda: %d, saknar extern e-post: %d", summary.sent.length, summary.notFound.length, summary.missingEmail.length);
  return summary;
}


/**
 * Skickar mejl med nytt tillfälligt lösenord efter administratörsåterställning.
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} primaryEmail
 * @param {string} recoveryEmail
 * @param {string} recoveryPhone
 * @param {string} temporaryPassword
 * @returns {boolean}
 */
function stgAnv_sendAdminPasswordResetEmail_(konfig, member, primaryEmail, recoveryEmail, recoveryPhone, temporaryPassword) {
  const expiry = stgAnv_getPasswordExpiry_(konfig);
  const vars = {
    firstName: member.first_name || "",
    lastName: member.last_name || "",
    fullName: ((member.first_name || "") + " " + (member.last_name || "")).trim(),
    primaryEmail: primaryEmail,
    recoveryEmail: recoveryEmail,
    recoveryPhone: recoveryPhone || "(saknas i Scoutnet)",
    temporaryPassword: temporaryPassword,
    expiryDays: expiry.days,
    expiryHours: expiry.hours,
    domain: konfig.DOMAIN,
    groupName: stgAnv_getGroupName_(konfig),
    adminEmail: stgAnv_getSetting_(konfig, "WELCOME_EMAIL_ADMIN_EMAIL", "") || ("admin@" + konfig.DOMAIN)
  };

  const subject = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "ADMIN_PASSWORD_RESET_SUBJECT", ""), vars);
  const body = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "ADMIN_PASSWORD_RESET_BODY", ""), vars);
  const emailOptions = stgAnv_buildEmailOptions_(konfig);

  try {
    GmailApp.sendEmail(recoveryEmail, subject, body, emailOptions);
    console.info("Admin-återställningsmejl skickat till %s för konto %s", recoveryEmail, primaryEmail);
    return true;
  }
  catch (err) {
    console.error("Misslyckades att skicka admin-återställningsmejl till %s för konto %s: %s", recoveryEmail, primaryEmail, err.message);
    return false;
  }
}


/**
 * Skickar "Välkommen tillbaka"-mejl till användarens externa återställnings-epost
 * när ett avstängt konto har återaktiverats.
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} primaryEmail
 * @param {string} recoveryEmail
 * @param {string} recoveryPhone
 * @returns {boolean}
 */
function stgAnv_sendReactivationEmail_(konfig, member, primaryEmail, recoveryEmail, recoveryPhone) {
  const expiry = stgAnv_getPasswordExpiry_(konfig);
  const vars = {
    firstName: member.first_name || "",
    lastName: member.last_name || "",
    fullName: ((member.first_name || "") + " " + (member.last_name || "")).trim(),
    primaryEmail: primaryEmail,
    recoveryEmail: recoveryEmail,
    recoveryPhone: recoveryPhone || "(saknas i Scoutnet)",
    expiryDays: expiry.days,
    expiryHours: expiry.hours,
    domain: konfig.DOMAIN,
    groupName: stgAnv_getGroupName_(konfig),
    adminEmail: stgAnv_getSetting_(konfig, "WELCOME_EMAIL_ADMIN_EMAIL", "") || ("admin@" + konfig.DOMAIN)
  };

  const subject = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "REACTIVATION_EMAIL_SUBJECT", ""), vars);
  const body = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "REACTIVATION_EMAIL_BODY", ""), vars);
  const emailOptions = stgAnv_buildEmailOptions_(konfig);

  try {
    GmailApp.sendEmail(recoveryEmail, subject, body, emailOptions);
    console.info("Återaktiveringsmejl skickat till %s för konto %s", recoveryEmail, primaryEmail);
    return true;
  }
  catch (err) {
    console.error("Misslyckades att skicka återaktiveringsmejl till %s för konto %s: %s", recoveryEmail, primaryEmail, err.message);
    return false;
  }
}


/**
 * Återställer lösenordet för angivna aktiva @stgscout.se-konton till ett nytt
 * 5-dagars tillfälligt lösenord och mejlar det till extern återställnings-epost.
 *
 * @param {Object} konfig
 * @param {string|string[]} epostLista
 * @returns {{reset: string[], notFound: string[], missingEmail: string[], failed: string[]}}
 */
function stgAnv_aterstallLosenordOchSkickaMejl_(konfig, epostLista) {
  const targets = stgAnv_parseEmailFilter_(epostLista);
  const summary = { reset: [], notFound: [], missingEmail: [], failed: [] };

  if (targets.length === 0) {
    console.error("Ange minst en @%s-adress, t.ex. aterstallLosenordOchSkickaMejl(\"fornamn.efternamn@%s\").", konfig.DOMAIN, konfig.DOMAIN);
    return summary;
  }

  const allMembers = "group" === konfig.ORGANISATION_TYPE
    ? stgAnv_fetchScoutnetMembers_(konfig, true, false)
    : [];
  const membersByNo = {};
  for (let i = 0; i < allMembers.length; i++) {
    membersByNo[allMembers[i].member_no] = allMembers[i];
  }

  for (let i = 0; i < targets.length; i++) {
    const targetEmail = targets[i];
    let u;
    try {
      u = AdminDirectory.Users.get(targetEmail);
    }
    catch (err) {
      console.error("Hittade inget Google-konto för %s: %s", targetEmail, err.message);
      summary.notFound.push(targetEmail);
      continue;
    }

    if (u.suspended) {
      console.warn("Kontot %s är avstängt — återställer inte lösenordet.", u.primaryEmail);
      summary.notFound.push(u.primaryEmail);
      continue;
    }

    const memberNo = stgAnv_getMemberNoFromGoogleUser_(u);
    const member = (memberNo && membersByNo[memberNo]) || {
      first_name: u.name ? u.name.givenName : "",
      last_name: u.name ? u.name.familyName : "",
      email: "",
      contact_alt_email: "",
      contact_mobile_phone: ""
    };

    const recoveryEmail = stgAnv_resolveRecoveryEmail_(konfig, member, u.recoveryEmail);
    const phnum = stgAnv_intPhoneNumber_(member.contact_mobile_phone);
    const phnumRecovery = stgAnv_validatePhonenumberForE164_(phnum) ? phnum : (u.recoveryPhone || "");

    if (!recoveryEmail) {
      console.error("AVBRYTER för %s — saknar extern e-postadress (återställer INTE lösenordet utan mottagare).", u.primaryEmail);
      summary.missingEmail.push(u.primaryEmail);
      continue;
    }

    const temporaryPassword = stgAnv_generateTemporaryPassword_(12);
    const patch = {
      password: temporaryPassword,
      changePasswordAtNextLogin: true,
      recoveryEmail: recoveryEmail
    };
    if (phnumRecovery) {
      patch.recoveryPhone = phnumRecovery;
    }

    try {
      AdminDirectory.Users.update(patch, u.primaryEmail);
    }
    catch (err) {
      console.error("Kunde inte återställa lösenordet för %s: %s", u.primaryEmail, err.message);
      summary.failed.push(u.primaryEmail);
      continue;
    }

    const sent = stgAnv_sendAdminPasswordResetEmail_(konfig, member, u.primaryEmail, recoveryEmail, phnumRecovery, temporaryPassword);
    if (sent) {
      const nowIso = new Date().toISOString();
      const keywords = stgAnv_mergeCustomKeywords_(u.keywords, {
        temp_password_sent: nowIso,
        temp_password_state: "active"
      });
      try {
        AdminDirectory.Users.update({ keywords: keywords }, u.primaryEmail);
      }
      catch (err) {
        console.error("Kunde inte spara temp_password_sent-nyckelord på %s: %s", u.primaryEmail, err.message);
      }
      summary.reset.push(u.primaryEmail);
    }
    else {
      summary.failed.push(u.primaryEmail);
    }
  }

  console.info("Klart! Återställda och mejlade: %d, ej hittade/avstängda: %d, saknar extern e-post: %d, fel: %d", summary.reset.length, summary.notFound.length, summary.missingEmail.length, summary.failed.length);
  return summary;
}


/**
 * Skickar mejl med instruktioner för att aktivera tvåstegsverifiering (2FA).
 * Skickas till användarens @stgscout.se-adress (och CC till extern återställnings-epost
 * om den finns och skiljer sig från primäradressen).
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} primaryEmail
 * @param {string} recoveryEmail
 * @param {boolean} isAdmin
 * @returns {boolean}
 */
function stgAnv_send2FAInstructionsEmail_(konfig, member, primaryEmail, recoveryEmail, isAdmin) {
  const roleNote = isAdmin
    ? "Eftersom ditt konto har administratörsbehörighet i kårens Google Workspace är tvåstegsverifiering särskilt viktigt (och ett krav för administratörer).\n\n"
    : "";

  const vars = {
    firstName: member.first_name || "",
    lastName: member.last_name || "",
    fullName: ((member.first_name || "") + " " + (member.last_name || "")).trim(),
    primaryEmail: primaryEmail,
    recoveryEmail: recoveryEmail || "",
    roleNote: roleNote,
    domain: konfig.DOMAIN,
    groupName: stgAnv_getGroupName_(konfig),
    adminEmail: stgAnv_getSetting_(konfig, "WELCOME_EMAIL_ADMIN_EMAIL", "") || ("admin@" + konfig.DOMAIN)
  };

  const subject = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "TWO_FA_EMAIL_SUBJECT", ""), vars);
  const body = stgAnv_renderTemplate_(stgAnv_getSetting_(konfig, "TWO_FA_EMAIL_BODY", ""), vars);
  const emailOptions = stgAnv_buildEmailOptions_(konfig);

  if (
    recoveryEmail &&
    stgAnv_checkIfEmail_(recoveryEmail) &&
    recoveryEmail.toLowerCase() !== primaryEmail.toLowerCase()
  ) {
    emailOptions.cc = recoveryEmail;
  }

  try {
    GmailApp.sendEmail(primaryEmail, subject, body, emailOptions);
    console.info("2FA-instruktioner skickade till %s%s", primaryEmail, emailOptions.cc ? " (CC: " + emailOptions.cc + ")" : "");
    return true;
  }
  catch (err) {
    console.error("Misslyckades att skicka 2FA-instruktioner till %s: %s", primaryEmail, err.message);
    return false;
  }
}


/**
 * Hämtar alla Google Workspace-konton i hela domänen (inklusive administratörer
 * som kan ligga utanför /Scoutnet).
 *
 * @param {Object} konfig
 * @returns {Object[]}
 */
function stgAnv_getAllDomainGoogleAccounts_(konfig) {
  const listOfUsers = [];

  for (let n = 0; n < 6; n++) {
    if (0 !== n) {
      console.warn("Funktionen stgAnv_getAllDomainGoogleAccounts_ körs " + n);
    }
    try {
      let pageToken, page;
      do {
        page = AdminDirectory.Users.list({
          domain: konfig.DOMAIN,
          orderBy: "givenName",
          maxResults: 150,
          pageToken: pageToken
        });
        if (page.users) {
          for (let i = 0; i < page.users.length; i++) {
            listOfUsers.push(page.users[i]);
          }
        }
        pageToken = page.nextPageToken;
      } while (pageToken);

      return listOfUsers;
    }
    catch (e) {
      console.error("Problem med att anropa AdminDirectory.Users.list i stgAnv_getAllDomainGoogleAccounts_");
      if (n === 5) {
        throw e;
      }
      Utilities.sleep((Math.pow(2, n) * 1000) + Math.round(Math.random() * 1000));
    }
  }
}


/**
 * Skickar (eller torrkör) 2FA-instruktioner till aktiva användare/admins utan 2FA.
 *
 * @param {Object} konfig
 * @param {{onlyAdmins?: boolean, filterEmails?: string|string[], dryRun?: boolean}} options
 * @returns {{sent: string[], alreadyEnrolled: string[], skipped: string[]}}
 */
function stgAnv_skicka2FAInstruktioner_(konfig, options) {
  const opts = options || {};
  const onlyAdmins = Boolean(opts.onlyAdmins);
  const dryRun = Boolean(opts.dryRun);
  const filterEmails = stgAnv_parseEmailFilter_(opts.filterEmails);
  const explicitTarget = filterEmails.length > 0;

  const allMembers = "group" === konfig.ORGANISATION_TYPE
    ? stgAnv_fetchScoutnetMembers_(konfig, true, false)
    : [];
  const membersByNo = {};
  for (let i = 0; i < allMembers.length; i++) {
    membersByNo[allMembers[i].member_no] = allMembers[i];
  }

  const allUsers = stgAnv_getAllDomainGoogleAccounts_(konfig);
  const summary = { sent: [], alreadyEnrolled: [], skipped: [] };

  console.info(
    "%s: 2FA-instruktioner (%s)",
    dryRun ? "=== TORRKÖRNING" : "=== SKICKAR",
    onlyAdmins ? "endast administratörer ===" : (explicitTarget ? "utvalda konton ===" : "alla aktiva inloggade ===")
  );

  for (let i = 0; i < allUsers.length; i++) {
    const u = allUsers[i];
    const primaryEmail = (u.primaryEmail || "").toLowerCase();
    const isAdmin = Boolean(u.isAdmin || u.isDelegatedAdmin);

    if (explicitTarget && !filterEmails.includes(primaryEmail)) {
      continue;
    }
    if (onlyAdmins && !isAdmin) {
      continue;
    }
    if (u.suspended) {
      if (explicitTarget || onlyAdmins) {
        console.log("Hoppar över %s — kontot är avstängt.", u.primaryEmail);
        summary.skipped.push(u.primaryEmail);
      }
      continue;
    }
    if (u.isEnrolledIn2Sv) {
      console.log("Hoppar över %s — har redan tvåstegsverifiering aktiverad.", u.primaryEmail);
      summary.alreadyEnrolled.push(u.primaryEmail);
      continue;
    }
    // Vid massutskick till vanliga användare: hoppa över konton som aldrig loggat in
    // (de behöver välkomstmejlet först). Admins och explicit angivna konton tas alltid med.
    if (!onlyAdmins && !explicitTarget && stgAnv_hasNeverLoggedIn_(u)) {
      summary.skipped.push(u.primaryEmail);
      continue;
    }

    const memberNo = stgAnv_getMemberNoFromGoogleUser_(u);
    const member = (memberNo && membersByNo[memberNo]) || {
      first_name: u.name ? u.name.givenName : "",
      last_name: u.name ? u.name.familyName : "",
      email: "",
      contact_alt_email: ""
    };
    const recoveryEmail = stgAnv_resolveRecoveryEmail_(konfig, member, u.recoveryEmail);

    if (dryRun) {
      console.info(
        "[TORRKÖRNING] Skulle skicka 2FA-instruktioner till %s%s [%s]",
        u.primaryEmail,
        recoveryEmail ? " (CC: " + recoveryEmail + ")" : "",
        isAdmin ? "ADMIN" : "användare"
      );
      summary.sent.push(u.primaryEmail);
      continue;
    }

    const sent = stgAnv_send2FAInstructionsEmail_(konfig, member, u.primaryEmail, recoveryEmail, isAdmin);
    if (sent) {
      summary.sent.push(u.primaryEmail);
    }
    else {
      summary.skipped.push(u.primaryEmail);
    }
  }

  console.info(
    "Klart! %s: %d, har redan 2FA: %d, hoppade över: %d",
    dryRun ? "Skulle skicka" : "Skickade",
    summary.sent.length,
    summary.alreadyEnrolled.length,
    summary.skipped.length
  );
  return summary;
}


/**
 * Meddelar administratören om ett nytt konto skapats men saknar extern e-post i Scoutnet.
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} primaryEmail
 */
function stgAnv_sendAdminMissingEmailAlert_(konfig, member, primaryEmail) {
  const adminEmail = konfig.WELCOME_EMAIL_ADMIN_EMAIL;
  if (!adminEmail) {
    return;
  }

  const fullName = ((member.first_name || "") + " " + (member.last_name || "")).trim();
  const subject = "Nytt konto saknar extern e-post för välkomstmejl (" + primaryEmail + ")";
  const body = [
    "Hej,",
    "",
    "Ett nytt Google Workspace-konto har skapats automatiskt, men inget välkomstmejl kunde skickas",
    "eftersom medlemmen saknar en extern e-postadress (utanför " + konfig.DOMAIN + ") i Scoutnet.",
    "",
    "Namn: " + fullName,
    "Medlemsnummer: " + (member.member_no || ""),
    "Nytt konto: " + primaryEmail,
    "Primär e-post i Scoutnet: " + (member.email || "(tom)"),
    "Alternativ e-post i Scoutnet: " + (member.contact_alt_email || "(tom)"),
    "",
    "Komplettera gärna medlemmens externa e-post i Scoutnet och kontakta personen manuellt."
  ].join("\n");

  try {
    GmailApp.sendEmail(adminEmail, subject, body);
    console.warn("Meddelade %s om att välkomstmejl inte kunde skickas för %s", adminEmail, primaryEmail);
  }
  catch (err) {
    console.error("Misslyckades att skicka admin-varning till %s: %s", adminEmail, err.message);
  }
}


// ============================================================================
// Kontohantering (skapa, uppdatera, avstänga, org-enheter, profilbild)
// ============================================================================

/**
 * Skapar en underorganisation om den inte finns (rekursivt för föräldraenheter).
 *
 * @param {string} orgUnitPath
 */
function stgAnv_createSuborganisationIfNeeded_(orgUnitPath) {
  const index = orgUnitPath.lastIndexOf("/");
  const parentOrgUnitPath = orgUnitPath.substring(0, index);
  const name = orgUnitPath.substring(index + 1, orgUnitPath.length);

  if (parentOrgUnitPath && !stgAnv_checkIfOrgUnitExists_(parentOrgUnitPath)) {
    stgAnv_createSuborganisationIfNeeded_(parentOrgUnitPath);
  }

  if (!stgAnv_checkIfOrgUnitExists_(orgUnitPath)) {
    const orgUnit = {
      name: name,
      parentOrgUnitPath: parentOrgUnitPath || "/"
    };

    try {
      AdminDirectory.Orgunits.insert(orgUnit, "my_customer");
      console.info("Skapade orgUnit " + orgUnitPath);
    }
    catch (e) {
      console.error("Misslyckades att skapa orgUnit " + orgUnitPath);
      console.error("Fel " + e);
    }
  }
}


/**
 * Kontrollerar om en organisationsenhet existerar.
 *
 * @param {string} orgUnitPath
 * @returns {boolean}
 */
function stgAnv_checkIfOrgUnitExists_(orgUnitPath) {
  try {
    AdminDirectory.Orgunits.list("my_customer", {
      orgUnitPath: orgUnitPath
    });
    return true;
  }
  catch (e) {
    console.log("OrgUnit " + orgUnitPath + " finns ej, men borde skapas");
    return false;
  }
}


/**
 * Gör namn redo för att vara en del i en användares e-postadress.
 *
 * @param {string} name
 * @returns {string}
 */
function stgAnv_makeNameReadyForEmailAdress_(name) {
  let nameEmail = name.toLowerCase().trim();
  nameEmail = nameEmail.replace(/([\s])+/g, ".");
  nameEmail = nameEmail.replace(/[.][\-]/g, "-").replace(/[\-][.]/g, "-");
  nameEmail = stgAnv_removeDiacritics_(nameEmail);
  nameEmail = nameEmail.replace(/[^0-9a-z.\-]/gi, "");
  return nameEmail;
}


/**
 * Skapar ett nytt Google-användarkonto, sätter återställningsuppgifter direkt
 * och skickar välkomstmejl (om aktiverat).
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {string} orgUnitPath
 */
function stgAnv_createAccount_(konfig, member, orgUnitPath) {
  if ("district" === konfig.ORGANISATION_TYPE) {
    member.contact_mobile_phone = member.mobile_phone;
  }

  const first_name = member.first_name;
  const first_name_email = stgAnv_makeNameReadyForEmailAdress_(first_name);

  const last_name = member.last_name;
  const last_name_email = stgAnv_makeNameReadyForEmailAdress_(last_name);

  let email = first_name_email + "." + last_name_email + "@" + konfig.DOMAIN;

  if (stgAnv_checkIfEmailExists_(konfig, email)) {
    for (let t = 1; t < 5; t++) {
      email = first_name_email + "." + last_name_email + t + "@" + konfig.DOMAIN;
      if (!stgAnv_checkIfEmailExists_(konfig, email)) {
        break;
      }
    }
  }

  const recoveryEmail = stgAnv_resolveRecoveryEmail_(konfig, member, "");
  const phnum = stgAnv_intPhoneNumber_(member.contact_mobile_phone);
  const phnum_recovery = stgAnv_validatePhonenumberForE164_(phnum) ? phnum : "";
  const temporaryPassword = stgAnv_generateTemporaryPassword_(12);

  let user = {
    primaryEmail: email,
    name: {
      givenName: first_name,
      familyName: last_name
    },
    externalIds: [
      {
        value: member.member_no,
        type: "organization"
      }
    ],
    orgUnitPath: orgUnitPath,
    password: temporaryPassword,
    changePasswordAtNextLogin: true
  };

  if (recoveryEmail) {
    user.recoveryEmail = recoveryEmail;
  }
  if (phnum_recovery) {
    user.recoveryPhone = phnum_recovery;
  }
  if (konfig.SYNC_USER_CONTACT_INFO && phnum) {
    user.phones = [
      {
        value: phnum,
        primary: true,
        type: "mobile"
      }
    ];
  }

  try {
    user = AdminDirectory.Users.insert(user);
    console.info("Användare %s skapad.", user.primaryEmail);
  }
  catch (err) {
    console.error("Misslyckades att skapa användare %s: %s", email, err.message);
    return;
  }

  if (stgAnv_getSetting_(konfig, "SEND_WELCOME_EMAIL", false)) {
    if (recoveryEmail) {
      const sent = stgAnv_sendWelcomeEmail_(konfig, member, user.primaryEmail, recoveryEmail, phnum_recovery, temporaryPassword);
      if (sent) {
        const nowIso = new Date().toISOString();
        const keywords = stgAnv_mergeCustomKeywords_(user.keywords, {
          welcome_email_sent: nowIso,
          initial_password_state: "active"
        });
        try {
          AdminDirectory.Users.update({ keywords: keywords }, user.primaryEmail);
        }
        catch (err) {
          console.error("Kunde inte spara welcome_email_sent-nyckelord på %s: %s", user.primaryEmail, err.message);
        }
      }
    }
    else {
      console.warn("Kan inte skicka välkomstmejl för %s — extern e-post saknas i Scoutnet.", user.primaryEmail);
      stgAnv_sendAdminMissingEmailAlert_(konfig, member, user.primaryEmail);
    }
  }
}


/**
 * Kontrollerar om ett konto med denna e-postadress existerar.
 *
 * @param {Object} konfig
 * @param {string} email
 * @returns {boolean}
 */
function stgAnv_checkIfEmailExists_(konfig, email) {
  const page = AdminDirectory.Users.list({
    domain: konfig.DOMAIN,
    query: "email='" + email + "'",
    orderBy: "givenName",
    maxResults: 1
  });

  if (page.users) {
    console.warn("Denna adress finns redan " + email);
    return true;
  }
  console.info("Ingen användare hittades med " + email);
  return false;
}


/**
 * Uppdaterar befintligt konto vid behov:
 *  - namn, org-enhet, återställnings-epost (med @DOMAIN -> contact_alt_email fallback),
 *    återställningsnummer, mobilnummer, profilbild, återaktivering
 *  - 48h utgång av tillfälligt lösenord för nya konton som ännu inte loggat in
 *  - 7-dagars påminnelsemejl för nya konton som fortfarande aldrig loggat in
 *
 * @param {Object} konfig
 * @param {Object} member
 * @param {Object} useraccount
 * @param {string} orgUnitPath
 * @param {string} defaultUserAvatar
 * @param {string} defaultUserAvatarId
 */
function stgAnv_updateAccount_(konfig, member, useraccount, orgUnitPath, defaultUserAvatar, defaultUserAvatarId) {
  if ("district" === konfig.ORGANISATION_TYPE) {
    member.contact_mobile_phone = member.mobile_phone;
  }

  const phnum = stgAnv_intPhoneNumber_(member.contact_mobile_phone);
  const phnum_recovery = stgAnv_validatePhonenumberForE164_(phnum) ? phnum : "";

  const desiredRecoveryEmail = stgAnv_resolveRecoveryEmail_(konfig, member, useraccount.recoveryEmail);
  const currentRecoveryEmail = (useraccount.recoveryEmail || "").trim().toLowerCase();

  let accountPrimaryPhoneNumber = "";
  if (typeof useraccount.phones !== "undefined" && useraccount.phones) {
    const primaryMobile = useraccount.phones.find(p => p.type === "mobile" && p.primary === true);
    if (primaryMobile) {
      accountPrimaryPhoneNumber = primaryMobile.value;
    }
  }

  const accountKeywordAvatarUpdated = stgAnv_getCustomKeyword_(useraccount, "avatar_updated");

  if (typeof konfig.SYNC_USER_AVATAR === "undefined" || !konfig.SYNC_USER_AVATAR) {
    console.log("Ska ej synkronisera profilbild");
    member.avatar_updated = "";
    member.avatar_url = "";
  }

  let shouldBeKeywordAvatarUpdated = member.avatar_updated;
  if (!shouldBeKeywordAvatarUpdated) {
    if (typeof defaultUserAvatar !== "undefined" && defaultUserAvatar) {
      shouldBeKeywordAvatarUpdated = defaultUserAvatarId;
      console.log("Ska använda standardbild för denna person");
    }
  }
  else {
    console.log("Personen har en egen profilbild i Scoutnet som ska användas");
  }

  if (typeof useraccount.thumbnailPhotoEtag !== "undefined") {
    shouldBeKeywordAvatarUpdated += useraccount.thumbnailPhotoEtag;
  }

  // Kontrollera utgång av tillfälligt lösenord (standard: 5 dagar)
  const nowMs = Date.now();
  const neverLoggedIn = stgAnv_hasNeverLoggedIn_(useraccount);
  const welcomeSentAtStr = stgAnv_getCustomKeyword_(useraccount, "welcome_email_sent");
  const welcomeSentMs = welcomeSentAtStr ? Date.parse(welcomeSentAtStr) : NaN;
  const initialPwState = stgAnv_getCustomKeyword_(useraccount, "initial_password_state");
  const reminderSentAtStr = stgAnv_getCustomKeyword_(useraccount, "reminder_email_sent");
  const tempPwSentAtStr = stgAnv_getCustomKeyword_(useraccount, "temp_password_sent");
  const tempPwSentMs = tempPwSentAtStr ? Date.parse(tempPwSentAtStr) : NaN;
  const tempPwState = stgAnv_getCustomKeyword_(useraccount, "temp_password_state");

  const expiryHours = stgAnv_getPasswordExpiry_(konfig).hours;
  const reminderDays = Number(stgAnv_getSetting_(konfig, "WELCOME_REMINDER_AFTER_DAYS", 7)) || 7;

  const user = {};
  const keywordUpdates = {};

  if (useraccount.name.givenName !== member.first_name) {
    if (!user.name) {
      user.name = {};
    }
    console.log("Nytt förnamn: %s", member.first_name);
    user.name.givenName = member.first_name;
  }

  if (useraccount.name.familyName !== member.last_name) {
    if (!user.name) {
      user.name = {};
    }
    console.log("Nytt efternamn: %s", member.last_name);
    user.name.familyName = member.last_name;
  }

  if (useraccount.orgUnitPath !== orgUnitPath) {
    console.log("Ny organisationsenhet: %s", orgUnitPath);
    user.orgUnitPath = orgUnitPath;
  }

  if (currentRecoveryEmail !== desiredRecoveryEmail) {
    console.log("Ny återställningse-post: %s (var: %s)", desiredRecoveryEmail || "(tom)", currentRecoveryEmail || "(tom)");
    user.recoveryEmail = desiredRecoveryEmail;
  }

  if ((useraccount.recoveryPhone !== phnum_recovery) && (!(!useraccount.recoveryPhone && phnum_recovery === ""))) {
    console.log("Nytt återställningsnummer: %s", phnum_recovery);
    user.recoveryPhone = phnum_recovery;
  }

  if (konfig.SYNC_USER_CONTACT_INFO && accountPrimaryPhoneNumber !== phnum) {
    console.log("Nytt mobilnummer: %s", phnum);
    user.phones = stgAnv_findPhoneNumbersToBeForUser_(useraccount, phnum);
  }

  if (accountKeywordAvatarUpdated !== shouldBeKeywordAvatarUpdated) {
    console.log("Profilbilden ska uppdateras");
    keywordUpdates.avatar_updated = stgAnv_updateUserPhoto_(member, useraccount, defaultUserAvatar, defaultUserAvatarId, shouldBeKeywordAvatarUpdated);
  }

  if (useraccount.suspended) {
    console.info("Aktiverat kontot igen.");
    user.suspended = false;
  }

  // Hantera utgång av tillfälligt lösenord från välkomstmejl (standard: efter 5 dagar)
  if (initialPwState === "active") {
    if (!neverLoggedIn) {
      console.log("Användaren %s har loggat in — markerar tillfälligt lösenord som använt.", useraccount.primaryEmail);
      keywordUpdates.initial_password_state = "used";
    }
    else if (!isNaN(welcomeSentMs) && (nowMs - welcomeSentMs) >= expiryHours * 3600 * 1000) {
      console.info("Tillfälligt lösenord har löpt ut efter %d timmar för %s — roterar lösenord.", expiryHours, useraccount.primaryEmail);
      user.password = stgAnv_generateTemporaryPassword_(16);
      user.changePasswordAtNextLogin = true;
      keywordUpdates.initial_password_state = "expired";
    }
  }

  // Hantera utgång av tillfälligt lösenord från admin-återställning (standard: efter 5 dagar)
  if (tempPwState === "active") {
    if (stgAnv_hasLoggedInSince_(useraccount, tempPwSentMs)) {
      console.log("Användaren %s har loggat in efter admin-återställning — markerar tillfälligt lösenord som använt.", useraccount.primaryEmail);
      keywordUpdates.temp_password_state = "used";
    }
    else if (!isNaN(tempPwSentMs) && (nowMs - tempPwSentMs) >= expiryHours * 3600 * 1000) {
      console.info("Tillfälligt admin-återställningslösenord har löpt ut efter %d timmar för %s — roterar lösenord.", expiryHours, useraccount.primaryEmail);
      user.password = stgAnv_generateTemporaryPassword_(16);
      user.changePasswordAtNextLogin = true;
      keywordUpdates.temp_password_state = "expired";
    }
  }

  let updatedKeywords = useraccount.keywords;
  if (Object.keys(keywordUpdates).length > 0) {
    updatedKeywords = stgAnv_mergeCustomKeywords_(useraccount.keywords, keywordUpdates);
    user.keywords = updatedKeywords;
  }

  const wasSuspended = Boolean(useraccount.suspended);
  let accountUpdateSucceeded = false;

  if (Object.keys(user).length > 0) {
    try {
      console.info("Användare %s %s uppdateras", useraccount.name.givenName, useraccount.name.familyName);
      AdminDirectory.Users.update(user, useraccount.primaryEmail);
      accountUpdateSucceeded = true;
    }
    catch (err) {
      console.error("--------------------------");
      console.error("Error: %s", err.message);
      console.error(user);
      console.error("--------------------------");
    }
  }

  // Skicka återaktiveringsmejl när ett avstängt konto aktiveras igen
  if (wasSuspended && accountUpdateSucceeded && stgAnv_getSetting_(konfig, "SEND_REACTIVATION_EMAIL", false)) {
    if (desiredRecoveryEmail) {
      stgAnv_sendReactivationEmail_(konfig, member, useraccount.primaryEmail, desiredRecoveryEmail, phnum_recovery);
    }
    else {
      console.warn("Kan inte skicka återaktiveringsmejl för %s — extern återställnings-epost saknas.", useraccount.primaryEmail);
      stgAnv_sendAdminMissingEmailAlert_(konfig, member, useraccount.primaryEmail);
    }
  }

  // Skicka 1-veckaspåminnelse om användaren fick välkomstmejl men fortfarande aldrig loggat in.
  // 2 timmars marginal hanterar normal tidsfönsterskillnad i nattliga Apps Script-utlösare.
  const reminderThresholdMs = Math.max(0, (reminderDays * 24 - 2) * 3600 * 1000);
  if (
    stgAnv_getSetting_(konfig, "SEND_WELCOME_REMINDER_EMAIL", false) &&
    neverLoggedIn &&
    !isNaN(welcomeSentMs) &&
    !reminderSentAtStr &&
    (nowMs - welcomeSentMs) >= reminderThresholdMs
  ) {
    if (desiredRecoveryEmail) {
      const sent = stgAnv_sendReminderEmail_(konfig, member, useraccount.primaryEmail, desiredRecoveryEmail, phnum_recovery);
      if (sent) {
        const keywordsWithReminder = stgAnv_mergeCustomKeywords_(updatedKeywords, {
          reminder_email_sent: new Date(nowMs).toISOString()
        });
        try {
          AdminDirectory.Users.update({ keywords: keywordsWithReminder }, useraccount.primaryEmail);
        }
        catch (err) {
          console.error("Kunde inte spara reminder_email_sent-nyckelord på %s: %s", useraccount.primaryEmail, err.message);
        }
      }
    }
    else {
      console.warn("Kan inte skicka påminnelsemejl för %s — extern återställnings-epost saknas.", useraccount.primaryEmail);
    }
  }
}


/**
 * Ger vilka telefonnummer som ska sättas för ett användarkonto.
 *
 * @param {Object} useraccount
 * @param {string} phnum
 * @returns {Object[]}
 */
function stgAnv_findPhoneNumbersToBeForUser_(useraccount, phnum) {
  let accountPhoneNumbersNotPrimaryOrTheSame = [];
  if (typeof useraccount.phones !== "undefined" && useraccount.phones) {
    if (-1 !== useraccount.phones.findIndex(phoneNumber => phoneNumber.primary !== true)) {
      accountPhoneNumbersNotPrimaryOrTheSame = useraccount.phones.filter(
        phoneNumber => phoneNumber.primary !== true && phoneNumber.value !== phnum
      );
    }
  }

  if (phnum) {
    accountPhoneNumbersNotPrimaryOrTheSame.push({
      value: phnum,
      primary: true,
      type: "mobile"
    });
  }
  return accountPhoneNumbersNotPrimaryOrTheSame;
}


/**
 * Uppdaterar profilbild och returnerar det nya värdet för avatar_updated-nyckelordet.
 *
 * @param {Object} member
 * @param {Object} useraccount
 * @param {string} defaultUserAvatar
 * @param {string} defaultUserAvatarId
 * @param {string} shouldBeKeywordAvatarUpdated
 * @returns {string}
 */
function stgAnv_updateUserPhoto_(member, useraccount, defaultUserAvatar, defaultUserAvatarId, shouldBeKeywordAvatarUpdated) {
  let keywordAvatarUpdatedToUpdate = "";

  if (shouldBeKeywordAvatarUpdated) {
    console.log("Finns ny profilbild. Antingen i Scoutnet eller ny standardbild");

    try {
      const data = stgAnv_getByteArrayImageToUse_(member.avatar_url, defaultUserAvatar);
      AdminDirectory.Users.Photos.update({ photoData: data }, useraccount.primaryEmail);
    }
    catch (err) {
      console.error("--------------------------");
      console.error("Error: %s", err.message);
      console.error("--------------------------");
    }

    try {
      const userPhoto = AdminDirectory.Users.get(useraccount.primaryEmail);
      const avatarId = stgAnv_getAvatarIdImageToUse_(member.avatar_updated, defaultUserAvatarId);
      keywordAvatarUpdatedToUpdate = avatarId + userPhoto.thumbnailPhotoEtag;
    }
    catch (err) {
      console.error("--------------------------");
      console.error("Error: %s", err.message);
      console.error("--------------------------");
    }
  }

  console.log("Den nya avatarUpdated " + keywordAvatarUpdatedToUpdate);
  return keywordAvatarUpdatedToUpdate;
}


/**
 * Stänger av användarkonto om det inte redan är avstängt.
 *
 * @param {Object} konfig
 * @param {Object} userAccount
 */
function stgAnv_suspendAccount_(konfig, userAccount) {
  const email = userAccount.primaryEmail;
  const suspended = userAccount.suspended;
  const orgUnitPath = userAccount.orgUnitPath;

  stgAnv_createSuborganisationIfNeeded_(konfig.SUSPENDED_ORG_UNIT_PATH);

  if (!suspended || (orgUnitPath !== konfig.SUSPENDED_ORG_UNIT_PATH)) {
    const user = {
      suspended: true,
      orgUnitPath: konfig.SUSPENDED_ORG_UNIT_PATH
    };

    AdminDirectory.Users.update(user, email);
    console.info("Användare %s är nu avstängd", email);
  }
  else {
    console.info("Användare %s är redan avstängd. Senast inloggad %s", email, userAccount.lastLoginTime);
  }
}


/**
 * Hämtar lista över alla aktiva scoutledare och andra funktionärer.
 *
 * @param {Object[]} allMembers
 * @returns {Object[]}
 */
function stgAnv_getScoutleaders_(allMembers) {
  const leaders = [];
  for (let i = 0; i < allMembers.length; i++) {
    if (allMembers[i].group_role.length !== 0 || allMembers[i].unit_role.length !== 0) {
      leaders.push(allMembers[i]);
    }
  }
  return leaders;
}


// ============================================================================
// Profilbild-hjälpare
// ============================================================================

function stgAnv_getByteArrayOfDefaultImage_(konfig) {
  return stgAnv_getByteArrayOfAnImage_(konfig.DEFAULT_USER_AVATAR_URL);
}

function stgAnv_getAvatarId_(avatar) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, avatar);
  return digest.toString();
}

function stgAnv_getByteArrayOfAnImage_(url) {
  try {
    const blob = UrlFetchApp.fetch(url).getBlob();
    return Utilities.base64EncodeWebSafe(blob.getBytes());
  }
  catch (err) {
    console.error("--------------------------");
    console.error("Error: %s", err.message);
    console.error("--------------------------");
  }
  return "";
}

function stgAnv_getByteArrayImageToUse_(avatar_url, defaultAvatar) {
  if (avatar_url) {
    return stgAnv_getByteArrayOfAnImage_(avatar_url);
  }
  return defaultAvatar;
}

function stgAnv_getAvatarIdImageToUse_(avatar_updated, defaultAvatarId) {
  if (avatar_updated) {
    return avatar_updated;
  }
  return defaultAvatarId;
}


// ============================================================================
// Hjälpfunktioner från Gemensamma_funktioner-lib.gs (för självständig körning)
// ============================================================================

function stgAnv_getGoogleAccounts_(konfig) {
  const listOfUsers = [];

  for (let n = 0; n < 6; n++) {
    if (0 !== n) {
      console.warn("Funktionen stgAnv_getGoogleAccounts_ körs " + n);
    }
    try {
      let pageToken, page;
      do {
        page = AdminDirectory.Users.list({
          domain: konfig.DOMAIN,
          query: "orgUnitPath='" + konfig.DEFAULT_ORG_UNIT_PATH + "'",
          orderBy: "givenName",
          maxResults: 150,
          pageToken: pageToken
        });
        const users = page.users;
        if (users) {
          for (let i = 0; i < users.length; i++) {
            listOfUsers.push(users[i]);
          }
        }
        else {
          console.warn("Ingen användare hittades i denna underorganisation.");
          return [];
        }
        pageToken = page.nextPageToken;
      } while (pageToken);

      return listOfUsers;
    }
    catch (e) {
      console.error("Problem med att anropa AdminDirectory.Users.list i stgAnv_getGoogleAccounts_");
      if (n === 5) {
        throw e;
      }
      Utilities.sleep((Math.pow(2, n) * 1000) + Math.round(Math.random() * 1000));
    }
  }
}

function stgAnv_urlFetch_(konfig, url, apiKey) {
  const authHeader = "Basic " + Utilities.base64Encode(konfig.SCOUTNET_GROUP_ID + ":" + apiKey);
  const response = UrlFetchApp.fetch(url, {
    muteHttpExceptions: true,
    headers: { Authorization: authHeader }
  });
  return response.getContentText();
}

function stgAnv_fetchScoutnetMemberFieldAsString_(medlem, nameOfField, lowerCase) {
  let fieldName = nameOfField;
  if (medlem[fieldName]) {
    fieldName = medlem[fieldName].value;
    fieldName = JSON.stringify(fieldName);
    fieldName = fieldName.substring(1, fieldName.length - 1).trim();
    fieldName = fieldName.replace(/"/g, "");
    if (lowerCase) {
      fieldName = fieldName.toLowerCase();
    }
  }
  else {
    fieldName = "";
  }
  return fieldName;
}

function stgAnv_setMemberFields_(medlem, notLowercase, lowercase) {
  const member = {};
  for (let i = 0; i < notLowercase.length; i++) {
    member[notLowercase[i]] = stgAnv_fetchScoutnetMemberFieldAsString_(medlem, notLowercase[i], false);
  }
  for (let i = 0; i < lowercase.length; i++) {
    member[lowercase[i]] = stgAnv_fetchScoutnetMemberFieldAsString_(medlem, lowercase[i], true);
  }
  return member;
}

function stgAnv_fetchScoutnetMembers_(konfig, forceUpdate, fetchWaitingMembers) {
  const cacheExpirationInSeconds = 21600;
  console.time("Hämta kårens alla medlemmar fetchWaitingMembers-" + fetchWaitingMembers);

  const cache = CacheService.getScriptCache();
  let kaka;
  let json;
  const extraUrlParam = fetchWaitingMembers ? "?waiting=1" : "";

  const cacheKey = "" + konfig.SCOUTNET_GROUP_ID + konfig.API_KEY_LIST_ALL;
  const cacheKeyDigest = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, cacheKey).toString();
  const cacheName = "fetchWaitingMembers " + fetchWaitingMembers + " " + cacheKeyDigest;

  if (forceUpdate || !(kaka = cache.get(cacheName))) {
    const url = "https://" + konfig.SCOUTNET_URL + "/api/" + konfig.ORGANISATION_TYPE + "/memberlist" + extraUrlParam;
    json = stgAnv_urlFetch_(konfig, url, konfig.API_KEY_LIST_ALL);
    if (json.length < 100000) {
      cache.put(cacheName, json, cacheExpirationInSeconds);
    }
  }
  else {
    json = kaka;
  }

  const data = JSON.parse(json);
  const medlemmar = data.data;
  const allMembers = [];

  const notLowercase = [
    "member_no", "first_name", "last_name", "nickname", "ssno",
    "note", "date_of_birth", "status",
    "created_at", "confirmed_at", "group", "unit", "patrol", "unit_role", "group_role",
    "sex", "address_co", "address_1", "address_2", "address_3", "postcode", "town",
    "country", "contact_mobile_phone", "contact_home_phone", "contact_mothers_name",
    "contact_mobile_mum", "contact_telephone_mum", "contact_fathers_name", "contact_mobile_dad",
    "contact_telephone_dad", "contact_leader_interest", "prev_term", "prev_term_due_date",
    "current_term", "current_term_due_date", "avatar_updated", "avatar_url"
  ];
  const lowercase = ["email", "contact_email_mum", "contact_email_dad", "contact_alt_email", "extra_emails"];

  for (const x in medlemmar) {
    allMembers.push(stgAnv_setMemberFields_(medlemmar[x], notLowercase, lowercase));
  }

  console.log("Antal medlemmar " + allMembers.length + " fetchWaitingMembers-" + fetchWaitingMembers);
  console.timeEnd("Hämta kårens alla medlemmar fetchWaitingMembers-" + fetchWaitingMembers);
  return allMembers;
}

function stgAnv_fetchScoutnetMembersMultipleMailinglists_(konfig, scoutnet_list_id, forceUpdate) {
  const allMembers = [];
  const cleaned = stgAnv_getCleanString_(scoutnet_list_id);
  const listOfScoutnetListIds = cleaned.split(",");
  console.log("Antal olika listId angivna = " + listOfScoutnetListIds.length);

  for (let i = 0; i < listOfScoutnetListIds.length; i++) {
    const id = listOfScoutnetListIds[i];
    if (id && !stgAnv_checkIfEmail_(id) && !(id.length === 1 && id.indexOf("@") === 0)) {
      allMembers.push.apply(allMembers, stgAnv_fetchScoutnetMembersOneMailinglist_(konfig, id, forceUpdate));
    }
  }

  const memberNumbers = stgAnv_getMemberNumbers_(allMembers);
  return stgAnv_getMembersByMemberNumbers_(allMembers, memberNumbers);
}

function stgAnv_fetchScoutnetMembersOneMailinglist_(konfig, scoutnet_list_id, forceUpdate) {
  const cacheExpirationInSeconds = 21600;
  console.time("Hämta e-postlista från Scoutnet " + scoutnet_list_id);

  const cache = CacheService.getScriptCache();
  const allMembers = [];

  if (scoutnet_list_id) {
    let kaka;
    let json;
    let data;

    const cacheKey = "" + konfig.SCOUTNET_GROUP_ID + konfig.API_KEY_MAILINGLISTS;
    const cacheKeyDigest = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, cacheKey).toString();
    const cacheName = cacheKeyDigest + scoutnet_list_id;

    if (forceUpdate || !(kaka = cache.get(cacheName))) {
      const email_fields = "&contact_fields=email_mum,email_dad,alt_email,mobile_phone";
      const url = "https://" + konfig.SCOUTNET_URL + "/api/" + konfig.ORGANISATION_TYPE + "/customlists?list_id=" + scoutnet_list_id + email_fields;
      json = stgAnv_urlFetch_(konfig, url, konfig.API_KEY_MAILINGLISTS);
      if (json.length < 100000) {
        cache.put(cacheName, json, cacheExpirationInSeconds);
      }
    }
    else {
      json = kaka;
    }

    try {
      data = JSON.parse(json);
    }
    catch (e) {
      console.error("Error. Gick ej att hämta listan " + scoutnet_list_id + " från Scoutnet");
      console.timeEnd("Hämta e-postlista från Scoutnet " + scoutnet_list_id);
      return allMembers;
    }

    const medlemmar = data.data;
    const notLowercase = ["member_no", "first_name", "last_name", "mobile_phone"];
    const lowercase = ["email", "email_mum", "email_dad", "alt_email", "extra_emails", "contact_email_mum", "contact_email_dad", "contact_alt_email"];

    for (const x in medlemmar) {
      allMembers.push(stgAnv_setMemberFields_(medlemmar[x], notLowercase, lowercase));
    }
  }

  console.timeEnd("Hämta e-postlista från Scoutnet " + scoutnet_list_id);
  return allMembers;
}

function stgAnv_getMemberNumbers_(members) {
  const memberNumbers = [];
  for (let i = 0; i < members.length; i++) {
    if (members[i].member_no) {
      memberNumbers.push(members[i].member_no);
    }
  }
  return stgAnv_removeDuplicates_(memberNumbers);
}

function stgAnv_getMembersByMemberNumbers_(members, memberNumbers) {
  const memberList = [];
  for (let i = 0; i < memberNumbers.length; i++) {
    const found = members.find(m => m.member_no === memberNumbers[i]);
    if (found) {
      memberList.push(found);
    }
  }
  return memberList;
}

function stgAnv_removeDuplicates_(list) {
  const unique = [];
  for (let i = 0; i < list.length; i++) {
    if (!unique.includes(list[i])) {
      unique.push(list[i]);
    }
  }
  return unique;
}

function stgAnv_getCleanString_(input) {
  let str = String(input || "");
  str = str.replace(/\(.*?\)/g, "");
  str = str.replace(/\s+/g, "");
  return str;
}

function stgAnv_checkIfEmail_(email) {
  const str = String(email || "");
  return str.length > 4 && str.includes("@") && str.includes(".");
}

function stgAnv_intPhoneNumber_(phnum) {
  if (!phnum) {
    return "";
  }
  let cleaned = String(phnum).replace(/[^0-9]+/g, "");
  cleaned = cleaned.replace(/[0]*/, "");
  if (!cleaned) {
    return "";
  }

  const countryCodes = ["44", "45", "46", "47", "358"];
  for (let i = 0; i < countryCodes.length; i++) {
    if (cleaned.startsWith(countryCodes[i])) {
      return "+" + cleaned;
    }
  }
  return "+46" + cleaned;
}

function stgAnv_validatePhonenumberForE164_(phnum) {
  const regex = /^\+[1-9]\d{5,14}$/;
  return regex.test(phnum);
}

function stgAnv_removeDiacritics_(str) {
  const defaultDiacriticsRemovalMap = [
    { base: "A", letters: /[\u0041\u24B6\uFF21\u00C0\u00C1\u00C2\u1EA6\u1EA4\u1EAA\u1EA8\u00C3\u0100\u0102\u1EB0\u1EAE\u1EB4\u1EB2\u0226\u01E0\u00C4\u01DE\u1EA2\u00C5\u01FA\u01CD\u0200\u0202\u1EA0\u1EAC\u1EB6\u1E00\u0104\u023A\u2C6F]/g },
    { base: "AE", letters: /[\u00C6\u01FC\u01E2]/g },
    { base: "C", letters: /[\u0043\u24B8\uFF23\u0106\u0108\u010A\u010C\u00C7\u1E08\u0187\u023B\uA73E]/g },
    { base: "D", letters: /[\u0044\u24B9\uFF24\u1E0A\u010E\u1E0C\u1E10\u1E12\u1E0E\u0110\u018B\u018A\u0189\uA779]/g },
    { base: "E", letters: /[\u0045\u24BA\uFF25\u00C8\u00C9\u00CA\u1EC0\u1EBE\u1EC4\u1EC2\u1EBC\u0112\u1E14\u1E16\u0114\u0116\u00CB\u1EBA\u011A\u0204\u0206\u1EB8\u1EC6\u0228\u1E1C\u0118\u1E18\u1E1A\u0190\u018E]/g },
    { base: "I", letters: /[\u0049\u24BE\uFF29\u00CC\u00CD\u00CE\u0128\u012A\u012C\u0130\u00CF\u1E2E\u1EC8\u01CF\u0208\u020A\u1ECA\u012E\u1E2C\u0197]/g },
    { base: "L", letters: /[\u004C\u24C1\uFF2C\u013F\u0139\u013D\u1E36\u1E38\u013B\u1E3C\u1E3A\u0141\u023D\u2C62\u2C60\uA748\uA746\uA780]/g },
    { base: "N", letters: /[\u004E\u24C3\uFF2E\u01F8\u0143\u00D1\u1E44\u0147\u1E46\u0145\u1E4A\u1E48\u0220\u019D\uA790\uA7A4]/g },
    { base: "O", letters: /[\u004F\u24C4\uFF2F\u00D2\u00D3\u00D4\u1ED2\u1ED0\u1ED6\u1ED4\u00D5\u1E4C\u022C\u1E4E\u014C\u1E50\u1E52\u014E\u022E\u0230\u00D6\u022A\u1ECE\u0150\u01D1\u020C\u020E\u01A0\u1EDC\u1EDA\u1EE0\u1EDE\u1EE2\u1ECC\u1ED8\u01EA\u01EC\u00D8\u01FE\u0186\u019F\uA74A\uA74C]/g },
    { base: "R", letters: /[\u0052\u24C7\uFF32\u0154\u1E58\u0158\u0210\u0212\u1E5A\u1E5C\u0156\u1E5E\u024C\u2C64\uA75A\uA7A6\uA782]/g },
    { base: "S", letters: /[\u0053\u24C8\uFF33\u1E9E\u015A\u1E64\u015C\u1E60\u0160\u1E66\u1E62\u1E68\u0218\u015E\u2C7E\uA7A8\uA784]/g },
    { base: "T", letters: /[\u0054\u24C9\uFF34\u1E6A\u0164\u1E6C\u021A\u0162\u1E70\u1E6E\u0166\u01AC\u01AE\u023E\uA786]/g },
    { base: "U", letters: /[\u0055\u24CA\uFF35\u00D9\u00DA\u00DB\u0168\u1E78\u016A\u1E7A\u016C\u00DC\u01DB\u01D7\u01D5\u01D9\u1EE6\u016E\u0170\u01D3\u0214\u0216\u01AF\u1EEA\u1EE8\u1EEE\u1EEC\u1EF0\u1EE4\u1E72\u0172\u1E76\u1E74\u0244]/g },
    { base: "Y", letters: /[\u0059\u24CE\uFF39\u1EF2\u00DD\u0176\u1EF8\u0232\u1E8E\u0178\u1EF6\u1EF4\u01B3\u024E\u1EFE]/g },
    { base: "Z", letters: /[\u005A\u24CF\uFF3A\u0179\u1E90\u017B\u017D\u1E92\u1E94\u01B5\u0224\u2C7F\u2C6B\uA762]/g },
    { base: "a", letters: /[\u0061\u24D0\uFF41\u1E9A\u00E0\u00E1\u00E2\u1EA7\u1EA5\u1EAB\u1EA9\u00E3\u0101\u0103\u1EB1\u1EAF\u1EB5\u1EB3\u0227\u01E1\u00E4\u01DF\u1EA3\u00E5\u01FB\u01CE\u0201\u0203\u1EA1\u1EAD\u1EB7\u1E01\u0105\u2C65\u0250]/g },
    { base: "ae", letters: /[\u00E6\u01FD\u01E3]/g },
    { base: "c", letters: /[\u0063\u24D2\uFF43\u0107\u0109\u010B\u010D\u00E7\u1E09\u0188\u023C\uA73F\u2184]/g },
    { base: "d", letters: /[\u0064\u24D3\uFF44\u1E0B\u010F\u1E0D\u1E11\u1E13\u1E0F\u0111\u018C\u0256\u0257\uA77A]/g },
    { base: "e", letters: /[\u0065\u24D4\uFF45\u00E8\u00E9\u00EA\u1EC1\u1EBF\u1EC5\u1EC3\u1EBD\u0113\u1E15\u1E17\u0115\u0117\u00EB\u1EBB\u011B\u0205\u0207\u1EB9\u1EC7\u0229\u1E1D\u0119\u1E19\u1E1B\u0247\u025B\u01DD]/g },
    { base: "i", letters: /[\u0069\u24D8\uFF49\u00EC\u00ED\u00EE\u0129\u012B\u012D\u00EF\u1E2F\u1EC9\u01D0\u0209\u020B\u1ECB\u012F\u1E2D\u0268\u0131]/g },
    { base: "l", letters: /[\u006C\u24DB\uFF4C\u0140\u013A\u013E\u1E37\u1E39\u013C\u1E3D\u1E3B\u017F\u0142\u019A\u026B\u2C61\uA749\uA781\uA747]/g },
    { base: "n", letters: /[\u006E\u24DD\uFF4E\u01F9\u0144\u00F1\u1E45\u0148\u1E47\u0146\u1E4B\u1E49\u019E\u0272\u0149\uA791\uA7A5]/g },
    { base: "o", letters: /[\u006F\u24DE\uFF4F\u00F2\u00F3\u00F4\u1ED3\u1ED1\u1ED7\u1ED5\u00F5\u1E4D\u022D\u1E4F\u014D\u1E51\u1E53\u014F\u022F\u0231\u00F6\u022B\u1ECF\u0151\u01D2\u020D\u020F\u01A1\u1EDD\u1EDB\u1EE1\u1EDF\u1EE3\u1ECD\u1ED9\u01EB\u01ED\u00F8\u01FF\u0254\uA74B\uA74D\u0275]/g },
    { base: "r", letters: /[\u0072\u24E1\uFF52\u0155\u1E59\u0159\u0211\u0213\u1E5B\u1E5D\u0157\u1E5F\u024D\u027D\uA75B\uA7A7\uA783]/g },
    { base: "s", letters: /[\u0073\u24E2\uFF53\u00DF\u015B\u1E65\u015D\u1E61\u0161\u1E67\u1E63\u1E69\u0219\u015F\u023F\uA7A9\uA785\u1E9B]/g },
    { base: "t", letters: /[\u0074\u24E3\uFF54\u1E6B\u1E97\u0165\u1E6D\u021B\u0163\u1E71\u1E6F\u0167\u01AD\u0288\u2C66\uA787]/g },
    { base: "u", letters: /[\u0075\u24E4\uFF55\u00F9\u00FA\u00FB\u0169\u1E79\u016B\u1E7B\u016D\u00FC\u01DC\u01D8\u01D6\u01DA\u1EE7\u016F\u0171\u01D4\u0215\u0217\u01B0\u1EEB\u1EE9\u1EEF\u1EED\u1EF1\u1EE5\u1E73\u0173\u1E77\u1E75\u0289]/g },
    { base: "y", letters: /[\u0079\u24E8\uFF59\u1EF3\u00FD\u0177\u1EF9\u0233\u1E8F\u00FF\u1EF7\u1E99\u1EF5\u01B4\u024F\u1EFF]/g },
    { base: "z", letters: /[\u007A\u24E9\uFF5A\u017A\u1E91\u017C\u017E\u1E93\u1E95\u01B6\u0225\u0240\u2C6C\uA763]/g }
  ];

  for (let i = 0; i < defaultDiacriticsRemovalMap.length; i++) {
    str = str.replace(defaultDiacriticsRemovalMap[i].letters, defaultDiacriticsRemovalMap[i].base);
  }
  return str;
}
