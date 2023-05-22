import { translation as translationDE } from "../../locals/de.mjs";
import { translation as translationEN } from "../../locals/en.mjs";
import { translation as translationFR } from "../../locals/fr.mjs";

import { translation as translationES } from "../../locals/es.mjs";
import { translation as translationIT } from "../../locals/it.mjs";

import { synxitValues, config } from "../../config.js";

const translateArray = {
  en: { data: translationEN, stable: true },
  de: { data: translationDE, stable: true },
  fr: { data: translationFR, stable: true },
  it: { data: translationIT, stable: false },
  es: { data: translationES, stable: false },
};

/**
 * Get the language of the user
 * @returns {string}
 */
export function getLang() {
  if (localStorage.getItem("lang") == undefined || localStorage.getItem("lang") == "auto") {
    localStorage.setItem("lang", "auto");
    const lang = (navigator.language || navigator.userLanguage).split("-")[0];
    if (translateArray[lang] != undefined) {
      return lang;
    } else {
      return config["defaultLang"];
    }
  } else {
    return localStorage.getItem("lang");
  }
}

export function translate(key) {
  const translateData = translateArray[getLang()]["data"];

  if (translateData["data"][key] == undefined) {
    if (synxitValues[key] == undefined) {
      return key;
    } else {
      return synxitValues[key];
    }
  } else {
    return translateData["data"][key];
  }
}

export function translateText(text) {
  return text.replace(/{__synxit_(.*?)}/g, (match, p1) => {
    return translate(match);
  });
}

export function translateElement(element) {
  element.innerHTML = translateText(element.innerHTML);
  return element;
}
