// An Apps Script web app owned by the event form's owner.
// Set MERRIMENT_FORM_ID, MERRIMENT_OFFER_SHEET_ID and MERRIMENT_FORMS_BRIDGE_SECRET
// as script properties. The offer sheet must be private to event staff.
const OFFER_WINDOW_MS = 24 * 60 * 60 * 1000;
const SYMBOLS = {
  laser: "star",
  microneedling: "dots",
  "weight-loss": "leaf",
  hydrafacial: "diamond",
};
const CHOICES = {
  laser: "LASER",
  microneedling: "MICRONEEDLING",
  "weight-loss": "WEIGHT LOSS",
  hydrafacial: "HYDRAFACIAL",
};
const FORM_ITEMS = {
  name: 1302857277,
  email: 1803095010,
  phone: 641862910,
  choice: 1743194000,
  rules: 2016687399,
  marketing: 56938616,
};
const LOG_TAB = "Scratcher offers";
const LOG_HEADERS = ["Code", "Unlocked at", "Book by", "Service", "Google Forms response ID", "Booked at"];

function doPost(event) {
  try {
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty("MERRIMENT_FORMS_BRIDGE_SECRET");
    const body = JSON.parse(event.postData.contents);
    if (!secret || typeof body.message !== "string" || body.message.length > 4096
      || !signatureMatches_(sign_(body.message, secret), body.signature)) return respond_(403);
    const input = JSON.parse(body.message);
    const now = Date.now();
    if (!Number.isFinite(input.timestamp) || Math.abs(now - input.timestamp) > 60000
      || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.token)) return respond_(400);

    const cardId = sign_("merriment-card:" + input.token, secret);
    const property = "entry_" + cardId;
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(8000)) return respond_(503);
    try {
      const existing = props.getProperty(property);
      const entry = existing ? JSON.parse(existing) : null;
      if (input.action === "submit") return submit_(props, property, secret, input.entry, entry);
      if (!entry || !entry.responseId) return respond_(404);
      const code = "R25-" + cardId.slice(0, 16).toUpperCase();
      const board = { tiles: entry.tiles, match: SYMBOLS[entry.choice] };
      const sheet = offerSheet_(props);
      const offer = readOffer_(sheet, code);
      if (input.action === "card") {
        return respond_(200, { board, cardId: cardId.slice(16, 40), offer, serverTime: Date.now() });
      }
      if (input.action !== "offer" || !Number.isInteger(input.opened) || input.opened < 0 || input.opened >= 2 ** board.tiles.length
        || board.tiles.filter((symbol, index) => symbol === board.match && (input.opened & (1 << index))).length < 3) {
        return respond_(400);
      }
      if (offer) return respond_(200, offer);
      const issuedAt = Date.now();
      const expiresAt = issuedAt + OFFER_WINDOW_MS;
      sheet.appendRow([code, new Date(issuedAt), new Date(expiresAt), CHOICES[entry.choice], entry.responseId, ""]);
      SpreadsheetApp.flush();
      return respond_(200, readOffer_(sheet, code));
    } finally {
      lock.releaseLock();
    }
  } catch {
    return respond_(503);
  }
}

function submit_(props, property, secret, input, entry) {
  if (!input || !Object.prototype.hasOwnProperty.call(CHOICES, input.choice) || input.rules !== true
    || typeof input.marketing !== "boolean") return respond_(400);
  const fingerprint = sign_(JSON.stringify(input), secret);
  if (entry && entry.fingerprint !== fingerprint) return respond_(409);
  if (entry && entry.responseId) return respond_(200, { accepted: true });
  const form = FormApp.openById(props.getProperty("MERRIMENT_FORM_ID"));
  const formFields = formFields_(form, input.choice);
  let responseId;
  if (entry) {
    const accepted = form.getResponses(new Date(entry.startedAt - 1))
      .find((response) => matches_(response, formFields, input));
    // A timed-out submission may already be saved. Retry readback only.
    if (!accepted) return respond_(503);
    responseId = accepted.getId();
  } else {
    if (!form.isAcceptingResponses()) return respond_(410);
    // Check the private offer ledger before accepting a new web entry.
    offerSheet_(props);
    const response = form.createResponse()
      .withItemResponse(formFields.name.createResponse(input.name))
      .withItemResponse(formFields.email.createResponse(input.email))
      .withItemResponse(formFields.choice.createResponse(formFields.choiceLabel))
      .withItemResponse(formFields.rules.createResponse([formFields.rulesLabel]));
    if (input.phone) response.withItemResponse(formFields.phone.createResponse(input.phone));
    if (input.marketing) response.withItemResponse(formFields.marketing.createResponse([formFields.marketingLabel]));
    entry = { fingerprint, choice: input.choice, tiles: newBoard_(input.choice), startedAt: Date.now() };
    props.setProperty(property, JSON.stringify(entry));
    responseId = response.submit().getId();
  }
  const saved = responseId && form.getResponse(responseId);
  if (!saved || !matches_(saved, formFields, input)) return respond_(503);
  props.setProperty(property, JSON.stringify({ ...entry, responseId }));
  return respond_(200, { accepted: true });
}

function formFields_(form, choice) {
  const fields = {
    name: form.getItemById(FORM_ITEMS.name).asTextItem(),
    email: form.getItemById(FORM_ITEMS.email).asTextItem(),
    phone: form.getItemById(FORM_ITEMS.phone).asTextItem(),
    choice: form.getItemById(FORM_ITEMS.choice).asMultipleChoiceItem(),
    rules: form.getItemById(FORM_ITEMS.rules).asCheckboxItem(),
    marketing: form.getItemById(FORM_ITEMS.marketing).asCheckboxItem(),
  };
  fields.choiceLabel = fields.choice.getChoices()
    .map((option) => option.getValue()).find((label) => label.startsWith(CHOICES[choice] + " — "));
  fields.rulesLabel = "I meet the eligibility requirements and agree to the Official Rules.";
  fields.marketingLabel = "Yes, email me Rella Aesthetics news and offers based on my interests. I can unsubscribe anytime. My choice does not affect my entry.";
  if (!fields.choiceLabel || !fields.rules.getChoices().some((option) => option.getValue() === fields.rulesLabel)
    || !fields.marketing.getChoices().some((option) => option.getValue() === fields.marketingLabel)) {
    throw new Error("Form options changed");
  }
  return fields;
}

function matches_(response, fields, input) {
  const answers = new Map(response.getItemResponses().map((itemResponse) => [
    itemResponse.getItem().getId(), itemResponse.getResponse(),
  ]));
  function answer(item) {
    return answers.get(item.getId()) ?? "";
  }
  return answer(fields.name) === input.name
    && answer(fields.email) === input.email
    && answer(fields.phone) === input.phone
    && answer(fields.choice) === fields.choiceLabel
    && Array.isArray(answer(fields.rules)) && answer(fields.rules)[0] === fields.rulesLabel
    && (input.marketing
      ? Array.isArray(answer(fields.marketing)) && answer(fields.marketing)[0] === fields.marketingLabel
      : answer(fields.marketing).length === 0);
}

function newBoard_(choice) {
  const tiles = Object.keys(SYMBOLS).flatMap((key) => Array(key === choice ? 3 : 2).fill(SYMBOLS[key]));
  for (let index = tiles.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [tiles[index], tiles[swap]] = [tiles[swap], tiles[index]];
  }
  return tiles;
}

function offerSheet_(props) {
  const sheet = SpreadsheetApp.openById(props.getProperty("MERRIMENT_OFFER_SHEET_ID")).getSheetByName(LOG_TAB);
  if (!sheet) throw new Error("Offer log is missing");
  return sheet;
}

function readOffer_(sheet, code) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const found = sheet.getRange(2, 1, lastRow - 1, 1).createTextFinder(code).matchEntireCell(true).findNext();
  if (!found) return null;
  const expiry = sheet.getRange(found.getRow(), 3).getValue();
  if (!(expiry instanceof Date)) throw new Error("Offer deadline is invalid");
  return { code, expiresAt: expiry.getTime() };
}

// Run from the owner-only script editor once to verify permissions and prepare the private log.
function prepareOfferLog() {
  const props = PropertiesService.getScriptProperties();
  const form = FormApp.openById(props.getProperty("MERRIMENT_FORM_ID"));
  Object.keys(CHOICES).forEach((key) => formFields_(form, key));
  const book = SpreadsheetApp.openById(props.getProperty("MERRIMENT_OFFER_SHEET_ID"));
  const sheet = book.getSheetByName(LOG_TAB) || book.insertSheet(LOG_TAB);
  if (sheet.getLastRow() !== 0) return;
  sheet.appendRow(LOG_HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange("B:C").setNumberFormat("mmm d, yyyy h:mm:ss AM/PM");
}

// Run once from the form owner's editor to authorize and prepare the connection.
function authorizeRellaGiveaway() {
  const props = PropertiesService.getScriptProperties();
  const form = FormApp.openById("1l5wq1a5GM4cFZ5F7zvHi5ONMrynosdr113Aqm2IqYn0");
  Object.keys(CHOICES).forEach((key) => formFields_(form, key));
  props.setProperty("MERRIMENT_FORM_ID", form.getId());
  if (!props.getProperty("MERRIMENT_OFFER_SHEET_ID")) {
    const book = SpreadsheetApp.create("Merriment on Main 2026 — Private Offer Log");
    book.setSpreadsheetTimeZone("America/Los_Angeles");
    props.setProperty("MERRIMENT_OFFER_SHEET_ID", book.getId());
  }
  prepareOfferLog();
}

function sign_(text, secret) {
  return Utilities.computeHmacSha256Signature(text, secret, Utilities.Charset.UTF_8)
    .map((value) => (value & 255).toString(16).padStart(2, "0")).join("");
}

function signatureMatches_(expected, received) {
  if (typeof received !== "string" || received.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ received.charCodeAt(index);
  }
  return difference === 0;
}

function respond_(status, data) {
  return ContentService.createTextOutput(JSON.stringify({ status, data }))
    .setMimeType(ContentService.MimeType.JSON);
}
