export function translate(key) {
  const translateArray = lang_de_DE;
  return translateArray["data"][key];
}

export function translateText(text) {
  return text.replace(/{__synxit_translate_(.*?)}/g, (match, p1) => {
    return translate(match);
  });
}

export function translateElement(element) {
  element.innerHTML = translateText(element.innerHTML);
  return element;
}

export const lang_de_DE = {
  meta: {
    translators: [
      {
        name: "Lennis Jaumann",
        email: "lennis.jaumann@synxit.de",
      },
    ],
  },
  data: {
    "{__synxit_translate_access_denied_error_text}": "Der Zugriff auf die von Ihnen angefragte Resource wurde verweigert",
    "{__synxit_translate_access_denied_error}": "Zugriff verweigert",
    "{__synxit_translate_app_calendar}": "Kalender",
    "{__synxit_translate_app_chats}": "Chats",
    "{__synxit_translate_app_dashboard}": "Übersicht",
    "{__synxit_translate_app_files}": "Dateien",
    "{__synxit_translate_auth_heading}": "Anmelden auf synxit",
    "{__synxit_translate_chat_cite}": "Nachricht zitieren",
    "{__synxit_translate_chat_msg_raw_data}": "Rohdaten",
    "{__synxit_translate_chat_report_message}": "Nachricht melden",
    "{__synxit_translate_copy}": "Kopieren",
    "{__synxit_translate_delete}": "Löschen",
    "{__synxit_translate_dummy}": "Dummy Text",
    "{__synxit_translate_email_address}": "Email Adresse",
    "{__synxit_translate_files_create_folder}": "Ordner erstellen",
    "{__synxit_translate_files_upload}": "Dateien hochladen",
    "{__synxit_translate_forgot_password}": "Passwort vergessen?",
    "{__synxit_translate_go_back}": "Zurück",
    "{__synxit_translate_good_afternoon}": "Guten Nachmittag",
    "{__synxit_translate_good_evening}": "Guten Abend",
    "{__synxit_translate_good_morning}": "Guten Morgen",
    "{__synxit_translate_help}": "Hilfe",
    "{__synxit_translate_imprint}": "Impressum",
    "{__synxit_translate_internal_error_text}": "Es ist ein interner Fehler aufgetreten",
    "{__synxit_translate_internal_error}": "Internen Fehler",
    "{__synxit_translate_ip_address}": "IP-Adresse",
    "{__synxit_translate_login}": "Anmelden",
    "{__synxit_translate_logout}": "Abmelden",
    "{__synxit_translate_not_found_error_text}": "Die von Ihnen angefragte Resource wurde nicht gefunden",
    "{__synxit_translate_not_found_error}": "Nicht gefunden",
    "{__synxit_translate_password}": "Passwort",
    "{__synxit_translate_privacy}": "Datenschutz",
    "{__synxit_translate_reset_password}": "Passwort zurücksetzen",
    "{__synxit_translate_settings_profile}": "Profil",
    "{__synxit_translate_settings_security}": "Sicherheit",
    "{__synxit_translate_settings_sessions}": "Sitzungen",
    "{__synxit_translate_settings_social}": "Freunde",
    "{__synxit_translate_settings}": "Einstellungen",
    "{__synxit_translate_staff_only_error}": "STAFF ONLY",
    "{__synxit_translate_staff_only_text}": "Zugriff nur für Administratoren",
    "{__synxit_translate_technical_data}": "Technische Daten",
    "{__synxit_translate_unexpected_error_text}": "Es ist ein unerwarteter Fehler aufgetreten",
    "{__synxit_translate_unexpected_error}": "Unerwartet Fehler",
    "{__synxit_translate_username}": "Nutzername",
    "{__synxit_translate_wrong_credentials}": "Falsche Anmeldedaten",
  },
};
