/**
 * @author Emil Öhman <emil.ohman@scouterna.se>
 * @website https://github.com/Scouterna
 * @version 2022-12-30
 *
 * STGSCOUT: Utökar Scoutnet-menyn i Google Kalkylark med undermenyn
 * "Kårkonto & mejl" för admin-åtgärder (lösenordsåterställning, aldrig inloggade,
 * 2FA-instruktioner och testmejl) med bekräftelsedialoger.
 */


/**
 * Funktion för att skapa menyn i kalkylarket
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu("Scoutnet")
    .addSubMenu(ui.createMenu("Användare")
      .addItem("Synkronisera användare", "synkroniseraAnvandare"))
    .addSubMenu(ui.createMenu("Kårkonto & mejl")
      .addItem("Återställ lösenord & skicka mejl...", "menyAterstallLosenord")
      .addItem("Skicka lösenordsinstruktioner...", "menySkickaLosenordsinstruktioner")
      .addSeparator()
      .addItem("Aldrig inloggade: Visa lista (torrkörning)", "menyEjInloggadeTorrkorning")
      .addItem("Aldrig inloggade: Skicka välkomstmejl...", "menyEjInloggadeSkicka")
      .addSeparator()
      .addItem("2FA till admins: Visa lista (torrkörning)", "meny2FAAdminsTorrkorning")
      .addItem("2FA till admins: Skicka instruktioner", "meny2FAAdminsSkicka")
      .addItem("2FA till användare: Visa lista / skicka...", "meny2FAAnvandare")
      .addSeparator()
      .addItem("Skicka testmejl (alla mallar) till admin", "menySkickaTestmejl"))
    .addSubMenu(ui.createMenu("Grupper")
      .addItem("Synkronisera alla grupper", "synkroniseraGrupperAllaRader")
      .addItem("Synkronisera GrupperVissaRader1", "synkroniseraGrupperVissaRader1")
      .addItem("Synkronisera GrupperVissaRader2", "synkroniseraGrupperVissaRader2")
      .addItem("Synkronisera GrupperVissaRader3", "synkroniseraGrupperVissaRader3")
      .addItem("Synkronisera GrupperVissaRaderOchEtikett1", "synkroniseraGrupperVissaRaderOchEtikett1")
      .addItem("Synkronisera GrupperVissEtikett1", "synkroniseraGrupperVissEtikett1")
      .addItem("Visa enkel layout", "visaEnkelLayoutGrupper")
      .addItem("Visa avancerad layout", "visaAvanceradLayoutGrupper"))
    .addSubMenu(ui.createMenu("Medlemslistor")
      .addItem("Uppdatera alla", "medlemslistorUppdateraEnbart"))
    .addToUi();
}


/**
 * Formaterar en lista med e-postadresser kortfattat för visning i dialogrutor.
 *
 * @param {string[]} list
 * @param {number} [maxItems=15]
 * @returns {string}
 */
function stgMeny_formatList_(list, maxItems) {
  const limit = maxItems || 15;
  if (!list || list.length === 0) {
    return "(inga)";
  }
  const shown = list.slice(0, limit).join("\n");
  if (list.length > limit) {
    return shown + "\n... och " + (list.length - limit) + " till";
  }
  return shown;
}


/**
 * Menyval: Återställ lösenord för angivna användare och mejla nytt 5-dagars lösenord.
 */
function menyAterstallLosenord() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt(
    "Återställ lösenord & skicka mejl",
    "Ange en eller flera @" + KONFIG_OBJECT.DOMAIN + "-adresser (separerade med kommatecken):",
    ui.ButtonSet.OK_CANCEL
  );
  if (resp.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const input = resp.getResponseText().trim();
  if (!input) {
    ui.alert("Ingen e-postadress angavs.");
    return;
  }

  const confirm = ui.alert(
    "Bekräfta lösenordsåterställning",
    "Detta återställer lösenordet (nytt 5-dagars tillfälligt lösenord) och mejlar till extern återställnings-epost för:\n\n" +
      input + "\n\nVill du fortsätta?",
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) {
    return;
  }

  const res = aterstallLosenordOchSkickaMejl(input);
  ui.alert(
    "Resultat — Återställ lösenord",
    "Återställda & mejlade (" + res.reset.length + "):\n" + stgMeny_formatList_(res.reset) +
      "\n\nSaknar extern e-post — ej återställda (" + res.missingEmail.length + "):\n" + stgMeny_formatList_(res.missingEmail) +
      "\n\nEj hittade / avstängda (" + res.notFound.length + "):\n" + stgMeny_formatList_(res.notFound) +
      (res.failed.length > 0 ? "\n\nFel (" + res.failed.length + "):\n" + stgMeny_formatList_(res.failed) : ""),
    ui.ButtonSet.OK
  );
}


/**
 * Menyval: Skicka instruktioner för lösenordsåterställning (ändrar inte lösenordet).
 */
function menySkickaLosenordsinstruktioner() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt(
    "Skicka lösenordsinstruktioner",
    "Ange en eller flera @" + KONFIG_OBJECT.DOMAIN + "-adresser (separerade med kommatecken).\nAnvändarens lösenord ändras INTE:",
    ui.ButtonSet.OK_CANCEL
  );
  if (resp.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const input = resp.getResponseText().trim();
  if (!input) {
    ui.alert("Ingen e-postadress angavs.");
    return;
  }

  const res = skickaLosenordsinstruktioner(input);
  ui.alert(
    "Resultat — Lösenordsinstruktioner",
    "Skickade (" + res.sent.length + "):\n" + stgMeny_formatList_(res.sent) +
      "\n\nSaknar extern e-post (" + res.missingEmail.length + "):\n" + stgMeny_formatList_(res.missingEmail) +
      "\n\nEj hittade / avstängda (" + res.notFound.length + "):\n" + stgMeny_formatList_(res.notFound),
    ui.ButtonSet.OK
  );
}


/**
 * Formaterar en lista med kontodetaljer (skapandedatum, e-post, org-enhet) med nyaste överst.
 *
 * @param {Object[]} details
 * @param {number} [maxItems=20]
 * @returns {string}
 */
function stgMeny_formatAccountDetails_(details, maxItems) {
  const limit = maxItems || 20;
  if (!details || details.length === 0) {
    return "(inga)";
  }
  const prefix = (KONFIG_OBJECT.DEFAULT_ORG_UNIT_PATH || "/Scoutnet") + "/";
  const lines = details.slice(0, limit).map(d => {
    let ou = d.orgUnitPath || "";
    if (ou.startsWith(prefix)) {
      ou = ou.substring(prefix.length);
    }
    return d.created + "  " + d.email + (ou ? "  (" + ou + ")" : "");
  });
  if (details.length > limit) {
    lines.push("... och " + (details.length - limit) + " äldre till");
  }
  return lines.join("\n");
}


/**
 * Menyval: Torrkörning för välkomstmejl till befintliga aldrig inloggade konton (nyast överst).
 */
function menyEjInloggadeTorrkorning() {
  const ui = SpreadsheetApp.getUi();
  const res = skickaValkomstmejlTillEjInloggadeTorrkorning();
  ui.alert(
    "Torrkörning — Aldrig inloggade konton, nyast överst (inga mejl skickades)",
    "Skulle få välkomstmejl (" + res.sent.length + "):\n" + stgMeny_formatAccountDetails_(res.sentDetails, 20) +
      "\n\nSaknar extern e-post (" + res.missingEmail.length + "):\n" + stgMeny_formatAccountDetails_(res.missingEmailDetails, 10) +
      "\n\nHoppade över (" + res.skipped.length + ")",
    ui.ButtonSet.OK
  );
}


/**
 * Menyval: Skicka välkomstmejl (med nytt 5-dagars tillfälligt lösenord) till aldrig inloggade konton.
 */
function menyEjInloggadeSkicka() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt(
    "Skicka välkomstmejl till aldrig inloggade",
    "Ange något av följande:\n" +
      "• En eller flera @" + KONFIG_OBJECT.DOMAIN + "-adresser (kommaseparerade)\n" +
      "• Ett startdatum ÅÅÅÅ-MM-DD (t.ex. 2026-08-01) för konton skapade fr.o.m. det datumet\n" +
      "• Lämna TOMT för alla aktiva aldrig inloggade som inte fått välkomstmejl ännu:",
    ui.ButtonSet.OK_CANCEL
  );
  if (resp.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const input = resp.getResponseText().trim();
  const preview = skickaValkomstmejlTillEjInloggadeTorrkorning(input || undefined);

  if (preview.sent.length === 0) {
    ui.alert(
      "Inga mottagare",
      "Inga konton matchade för utskick.\n\nSaknar extern e-post (" + preview.missingEmail.length + "):\n" +
        stgMeny_formatAccountDetails_(preview.missingEmailDetails, 10) +
        "\n\nHoppade över (" + preview.skipped.length + ")",
      ui.ButtonSet.OK
    );
    return;
  }

  const confirm = ui.alert(
    "Bekräfta utskick av välkomstmejl",
    "Detta sätter ett nytt 5-dagars tillfälligt lösenord och skickar välkomstmejl till " + preview.sent.length + " konto(n) (nyast överst):\n\n" +
      stgMeny_formatAccountDetails_(preview.sentDetails, 20) + "\n\nVill du fortsätta?",
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) {
    return;
  }

  const res = skickaValkomstmejlTillEjInloggade(input || undefined);
  ui.alert(
    "Resultat — Välkomstmejl till aldrig inloggade",
    "Skickade (" + res.sent.length + "):\n" + stgMeny_formatAccountDetails_(res.sentDetails, 20) +
      "\n\nSaknar extern e-post (" + res.missingEmail.length + "):\n" + stgMeny_formatAccountDetails_(res.missingEmailDetails, 10) +
      "\n\nHoppade över (" + res.skipped.length + ")",
    ui.ButtonSet.OK
  );
}


/**
 * Menyval: Torrkörning för 2FA-instruktioner till Google Workspace-administratörer.
 */
function meny2FAAdminsTorrkorning() {
  const ui = SpreadsheetApp.getUi();
  const res = skicka2FAInstruktionerTillAdminsTorrkorning();
  ui.alert(
    "Torrkörning — Administratörer utan 2FA (inga mejl skickades)",
    "Administratörer utan 2FA (" + res.sent.length + "):\n" + stgMeny_formatList_(res.sent) +
      "\n\nAdministratörer som redan har 2FA (" + res.alreadyEnrolled.length + "):\n" + stgMeny_formatList_(res.alreadyEnrolled),
    ui.ButtonSet.OK
  );
}


/**
 * Menyval: Skicka 2FA-instruktioner till administratörer utan 2FA (med bekräftelse).
 */
function meny2FAAdminsSkicka() {
  const ui = SpreadsheetApp.getUi();
  const preview = skicka2FAInstruktionerTillAdminsTorrkorning();

  if (preview.sent.length === 0) {
    ui.alert(
      "Alla administratörer har redan 2FA!",
      "Aktiva administratörer med 2FA (" + preview.alreadyEnrolled.length + "):\n" + stgMeny_formatList_(preview.alreadyEnrolled),
      ui.ButtonSet.OK
    );
    return;
  }

  const confirm = ui.alert(
    "Bekräfta utskick av 2FA-instruktioner till admins",
    "Skicka instruktioner för tvåstegsverifiering till " + preview.sent.length + " administratör(er) utan 2FA:\n\n" +
      stgMeny_formatList_(preview.sent) + "\n\nVill du fortsätta?",
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) {
    return;
  }

  const res = skicka2FAInstruktionerTillAdmins();
  ui.alert(
    "Resultat — 2FA till admins",
    "Skickade (" + res.sent.length + "):\n" + stgMeny_formatList_(res.sent) +
      "\n\nRedan 2FA (" + res.alreadyEnrolled.length + ")",
    ui.ButtonSet.OK
  );
}


/**
 * Menyval: Visa lista och skicka 2FA-instruktioner till utvalda eller alla aktiva användare utan 2FA.
 */
function meny2FAAnvandare() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt(
    "2FA-instruktioner till användare",
    "Ange en eller flera @" + KONFIG_OBJECT.DOMAIN + "-adresser (kommaseparerade),\neller lämna fältet TOMT för alla aktiva inloggade användare utan 2FA:",
    ui.ButtonSet.OK_CANCEL
  );
  if (resp.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const input = resp.getResponseText().trim();
  const preview = skicka2FAInstruktionerTorrkorning(input || undefined);

  if (preview.sent.length === 0) {
    ui.alert(
      "Inga mottagare utan 2FA",
      "Inga aktiva användare utan 2FA matchade.\n\nHar redan 2FA: " + preview.alreadyEnrolled.length +
        "\nHoppade över (t.ex. aldrig inloggade/avstängda): " + preview.skipped.length,
      ui.ButtonSet.OK
    );
    return;
  }

  const confirm = ui.alert(
    "Bekräfta utskick av 2FA-instruktioner",
    "Skicka 2FA-instruktioner till " + preview.sent.length + " användare utan 2FA:\n\n" +
      stgMeny_formatList_(preview.sent) + "\n\n(Redan 2FA: " + preview.alreadyEnrolled.length + ")\n\nVill du skicka nu?",
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) {
    return;
  }

  const res = skicka2FAInstruktioner(input || undefined);
  ui.alert(
    "Resultat — 2FA till användare",
    "Skickade (" + res.sent.length + "):\n" + stgMeny_formatList_(res.sent) +
      "\n\nRedan 2FA (" + res.alreadyEnrolled.length + ")",
    ui.ButtonSet.OK
  );
}


/**
 * Menyval: Skicka testkopior av samtliga 6 mejlmallar till WELCOME_EMAIL_ADMIN_EMAIL.
 */
function menySkickaTestmejl() {
  const ui = SpreadsheetApp.getUi();
  const toEmail = KONFIG_OBJECT.WELCOME_EMAIL_ADMIN_EMAIL || ("admin@" + KONFIG_OBJECT.DOMAIN);
  const confirm = ui.alert(
    "Skicka testmejl",
    "Skicka ett testexempel av varje mejlmall (välkomst, 7-dagars påminnelse, lösenordsinstruktioner, admin-återställning, återaktivering och 2FA) till:\n\n" +
      toEmail + "\n\nInga konton skapas eller ändras. Fortsätta?",
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) {
    return;
  }

  testaValkomstOchPaminnelseMejl(toEmail);
  testa2FAMejl(toEmail);
  ui.alert("Klart!", "Skickade 6 testmejl till " + toEmail + ".", ui.ButtonSet.OK);
}
