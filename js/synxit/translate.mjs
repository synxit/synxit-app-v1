import { translation as translationDE } from "../../locals/de.mjs";
import { translation as translationEN } from "../../locals/en.mjs";
import { translation as translationFR } from "../../locals/fr.mjs";

import { translation as translationES } from "../../locals/es.mjs";
import { translation as translationIT } from "../../locals/it.mjs";

const translateArray = {
  en: { data: translationEN, stable: true },
  de: { data: translationDE, stable: true },
  fr: { data: translationFR, stable: true },
  it: { data: translationIT, stable: false },
  es: { data: translationES, stable: false },
};

export function translate(key) {
  const translateData = translateArray["en"];
  return translateData["data"][key];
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
