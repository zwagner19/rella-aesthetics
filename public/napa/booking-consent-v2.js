/**
 * Rella Napa aesthetics WordPress attribution handoff.
 *
 * Only the two active legacy pages. Based on the live controller
 * 2c3ecb990a364b64d1526c60e6d54b6a9686c8ad1c26aab338b18dd4c02fb6e3.
 * Booking must remain native even when consent or storage is unavailable.
 *
 * Privacy contract: consented finite acquisition labels, click IDs, and opaque
 * numeric Ads IDs go only to
 * Rella's first-party attribution endpoint. This script does not push to GTM or
 * dataLayer, and emits no browser Ads conversion.
 */
(function rellaNapaAestheticsAttribution() {
  "use strict";

  var serverScopeProof = window.__rellaNapaAestheticsConsentScope;
  try { delete window.__rellaNapaAestheticsConsentScope; } catch (_error) {}
  var pagePaths = {
    1205: "/napa/filler",
    1207: "/napa/hyperhidrosis",
  };
  var bookingUrls = {
    1205: "https://book.experiencerella.com/book/napa/dermal-fillers",
    1207: "https://book.experiencerella.com/book/napa/hyperhidrosis-consult",
  };
  function normalizedPath(pathname) {
    var path = pathname;
    try { path = decodeURIComponent(path); } catch (_error) {}
    path = path.toLowerCase().replace(/\/{2,}/g, "/");
    if (path.length > 1) path = path.replace(/\/+$/, "");
    return path;
  }
  var expectedPath = serverScopeProof && pagePaths[serverScopeProof.pageId];
  var bookingUrl = serverScopeProof && bookingUrls[serverScopeProof.pageId];
  if (
    !serverScopeProof ||
    !expectedPath ||
    !bookingUrl ||
    serverScopeProof.path !== expectedPath ||
    normalizedPath(location.pathname) !== expectedPath ||
    serverScopeProof.version !== 1
  ) return;
  if (location.hostname !== "experiencerella.com") return;
  // WordPress injects this one-time proof only after resolving an approved page
  // ID and the matching exact path. The controller repeats both checks so a
  // misplaced script tag stays inert.
  var locationCode = "napa";

  var consentChoiceCookie = "__Host-rella_napa_aesthetics_consent_v1";
  var consentChoiceAttributes =
    "; Path=/; SameSite=Lax; Secure";
  var consentChoiceMaxAge = 2592000;
  var sourceChoiceCookie = "__Host-rella_source_consent_v1";
  var analyticsChoiceCookie = "__Host-rella_analytics_consent_v1";
  var publicAnalyticsOrigin = "https://analytics.experiencerella.com";
  var publicAnalyticsFrame = null;
  var publicAnalyticsFrameChoice = null;
  var publicAnalyticsSource = null;
  var publicAnalyticsSent = false;
  var publicAnalyticsNavigationId = null;
  var publicAnalyticsClear = Promise.resolve(true);
  var publicAnalyticsClearFailed = false;

  var deniedSentinel = "rella_ad_user_data_denied";
  var deniedSentinelAttributes =
    "; Domain=.experiencerella.com; Path=/; SameSite=Lax; Secure";
  var revocationHandleCookie = "rella_ad_attribution_revoke";
  var revocationHandleAttributes =
    "; Domain=.experiencerella.com; Path=/; SameSite=Lax; Secure";

  var canonical = [
    "gclid", "gbraid", "wbraid", "campaignid", "adgroupid",
  ];
  var legacy = [
    "gclsrc", "matchtype", "device", "network",
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "keyword", "gad_keyword", "gad_matchtype", "gad_device", "gad_network",
  ];
  var aliases = {
    gad_campaignid: "campaignid",
    gad_adgroupid: "adgroupid",
  };
  var paidClickNames = ["gclid", "gbraid", "wbraid"];
  var paidClickValuePattern = /^[A-Za-z0-9_.~-]{1,200}$/;
  var click = {};
  var removable = canonical.concat(legacy, Object.keys(aliases));

  var currentConsent = "unknown";
  var consentVersion = 0;
  var lastGrantedKey = null;
  var requestQueue = Promise.resolve();
  var denialRetryTimer = null;
  var denialRetryAttempt = 0;
  var denialRetryGeneration = 0;
  var withdrawalQueued = false;
  var activeGrantController = null;
  var consentChannel = null;
  var verifiedLocalGrant = false;
  var attributionRequestTimeoutMs = 8000;
  var consentUi = null;
  var consentInitialized = false;
  var explicitSourceChoice = false;
  var sourceTouch = null;
  var captureAcknowledged = false;
  var acknowledgedGrant = null;
  var capturePending = false;
  var currentRevocationHandle = readRevocationHandle();
  var requiresNewRevocationHandle = false;
  var revocationPredecessorHandle = null;
  // Storage can throw in restricted webviews. A missing receipt is never consent.
  function cookieParts() {
    try { return document.cookie.split(";"); } catch (_error) { return []; }
  }
  function writeCookie(value) {
    try { document.cookie = value; } catch (_error) { /* callers verify with readCookie */ }
  }
  var revocationPending = cookieParts().some(function (part) {
    return part.trim() === deniedSentinel + "=1";
  });

  function setDeniedSentinel() {
    writeCookie(deniedSentinel + "=1; Max-Age=2592000" +
      deniedSentinelAttributes);
    return readCookie(deniedSentinel) === "1";
  }

  function clearDeniedSentinel() {
    writeCookie(deniedSentinel +
      "=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT" +
      deniedSentinelAttributes);
    return readCookie(deniedSentinel) !== "1";
  }

  function readCookie(name) {
    var prefix = name + "=";
    var parts = cookieParts();
    for (var i = 0; i < parts.length; i += 1) {
      var part = parts[i].trim();
      if (part.indexOf(prefix) === 0) return part.slice(prefix.length);
    }
    return null;
  }

  function readRevocationHandle() {
    var value = readCookie(revocationHandleCookie);
    return value && /^rvh_[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
  }

  function readConsentChoice() {
    var value = readCookie(consentChoiceCookie);
    var match = /^(v1)\.(granted|denied)\.(\d{10})$/.exec(value || "");
    if (!match || value.length > 64) return "unknown";
    var decidedAt = Number(match[3]);
    var now = Math.floor(Date.now() / 1000);
    if (!Number.isSafeInteger(decidedAt)) return "unknown";
    if (decidedAt > now + 300 || now - decidedAt > consentChoiceMaxAge) {
      return "unknown";
    }
    if (match[2] === "granted") return "granted";
    if (match[2] === "denied") return "denied";
    return "unknown";
  }

  function persistConsentChoice(choice) {
    var decidedAt = Math.floor(Date.now() / 1000);
    writeCookie(consentChoiceCookie + "=v1." + choice + "." + decidedAt +
      "; Max-Age=" + consentChoiceMaxAge + consentChoiceAttributes);
    return readConsentChoice() === choice;
  }

  function hasSourceChoice() {
    var handle = readRevocationHandle();
    return readConsentChoice() === "granted" && handle &&
      readCookie(sourceChoiceCookie) ===
        readCookie(consentChoiceCookie) + "." + handle;
  }

  function persistSourceChoice(handle) {
    writeCookie(sourceChoiceCookie + "=" +
      readCookie(consentChoiceCookie) + "." + handle +
      "; Max-Age=" + consentChoiceMaxAge + consentChoiceAttributes);
    return hasSourceChoice();
  }

  function clearSourceChoice() {
    writeCookie(sourceChoiceCookie + "=; Max-Age=0" +
      consentChoiceAttributes);
  }

  function hasAnalyticsChoice() {
    var handle = readRevocationHandle();
    return readConsentChoice() === "granted" && handle &&
      readCookie(analyticsChoiceCookie) ===
        readCookie(consentChoiceCookie) + "." + handle;
  }

  function persistAnalyticsChoice(handle) {
    writeCookie(analyticsChoiceCookie + "=" +
      readCookie(consentChoiceCookie) + "." + handle +
      "; Max-Age=" + consentChoiceMaxAge + consentChoiceAttributes);
    return hasAnalyticsChoice();
  }

  function clearAnalyticsChoice() {
    if (readCookie(analyticsChoiceCookie) === null) return;
    writeCookie(analyticsChoiceCookie + "=; Max-Age=0" +
      consentChoiceAttributes);
  }

  function disposePublicAnalytics(clearRemote, ownedChoice) {
    var choiceBeingCleared = typeof ownedChoice === "string"
      ? ownedChoice : readCookie(analyticsChoiceCookie);
    if (typeof ownedChoice !== "string" || readCookie(analyticsChoiceCookie) === ownedChoice) {
      clearAnalyticsChoice();
    }
    var frame = publicAnalyticsFrame;
    publicAnalyticsFrame = null;
    publicAnalyticsFrameChoice = null;
    if (frame) {
      try {
        if (frame.contentWindow) frame.contentWindow.postMessage({
          type: "rella-public-analytics-v1", action: "dispose",
        }, publicAnalyticsOrigin);
      } catch (_error) {}
      if (frame.parentNode) frame.parentNode.removeChild(frame);
    }
    if (!clearRemote) return;
    publicAnalyticsClear = publicAnalyticsClear.then(function () {
      return fetch(publicAnalyticsOrigin + "/api/public-analytics/clear", {
        method: "POST", credentials: "include", keepalive: true,
        headers: { "Content-Type": "application/json" }, body: "{}",
        referrerPolicy: "no-referrer",
      }).then(function (response) { return response && response.ok === true; });
    }).catch(function () { return false; }).then(function (cleared) {
      if (!cleared) {
        publicAnalyticsClearFailed = true;
        if (readCookie(analyticsChoiceCookie) === choiceBeingCleared) clearAnalyticsChoice();
      }
      return cleared;
    });
  }

  function analyticsSourceSnapshot(touch) {
    var sources = [
      "google", "google_business_profile", "bing", "yahoo", "duckduckgo",
      "facebook", "instagram", "tiktok", "youtube", "linkedin", "email",
      "newsletter", "sms", "partner", "referral", "other", "direct_or_unknown",
    ];
    var media = ["cpc", "ppc", "paid_search", "organic", "paid_social", "social", "email", "sms", "referral", "none", "unknown"];
    if (!touch || sources.indexOf(touch.utm_source) === -1 ||
      media.indexOf(touch.utm_medium) === -1) return null;
    return { source: touch.utm_source, medium: touch.utm_medium };
  }

  function publicAnalyticsGrantIsCurrent() {
    return currentConsent === "granted" && !revocationPending &&
      captureAcknowledged && grantContextMatches(acknowledgedGrant) &&
      hasAnalyticsChoice() && readCookie(deniedSentinel) !== "1";
  }

  function startPublicAnalytics() {
    if (publicAnalyticsFrame || publicAnalyticsSent || publicAnalyticsClearFailed ||
      !publicAnalyticsSource || !publicAnalyticsGrantIsCurrent() || !document.body) return;
    var choice = readCookie(analyticsChoiceCookie);
    var pendingClear = publicAnalyticsClear;
    pendingClear.then(function (cleared) {
      if (!cleared || publicAnalyticsClearFailed || publicAnalyticsFrame || publicAnalyticsSent ||
        readCookie(analyticsChoiceCookie) !== choice || !publicAnalyticsGrantIsCurrent()) return;
      if (pendingClear !== publicAnalyticsClear) {
        startPublicAnalytics();
        return;
      }
      createPublicAnalyticsFrame();
    });
  }

  function createPublicAnalyticsFrame() {
    if (!publicAnalyticsNavigationId) {
      var bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      publicAnalyticsNavigationId = Array.prototype.map.call(bytes, function (byte) {
        return byte.toString(16).padStart(2, "0");
      }).join("");
    }
    var frame = document.createElement("iframe");
    var frameChoice = readCookie(analyticsChoiceCookie);
    frame.id = "rella-public-analytics-frame";
    frame.setAttribute("src", publicAnalyticsOrigin + "/api/public-analytics/frame");
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.setAttribute("aria-hidden", "true");
    frame.setAttribute("tabindex", "-1");
    frame.setAttribute("title", "Visitor measurement");
    frame.setAttribute("style", "display:none");
    frame.hidden = true;
    frame.addEventListener("error", function () {
      if (publicAnalyticsFrame === frame) disposePublicAnalytics(true, frameChoice);
    });
    publicAnalyticsFrame = frame;
    publicAnalyticsFrameChoice = frameChoice;
    document.body.appendChild(frame);
  }

  window.addEventListener("message", function (event) {
    var frame = publicAnalyticsFrame;
    var data = event && event.data;
    if (!frame || event.origin !== publicAnalyticsOrigin ||
      event.source !== frame.contentWindow || !data ||
      typeof data !== "object" || Array.isArray(data) ||
      Object.keys(data).sort().join(",") !== "action,type" ||
      data.type !== "rella-public-analytics-v1" || data.action !== "ready" ||
      publicAnalyticsSent) return;
    if (!publicAnalyticsGrantIsCurrent() || !publicAnalyticsSource) {
      disposePublicAnalytics(true, publicAnalyticsFrameChoice);
      return;
    }
    try {
      frame.contentWindow.postMessage({
        type: "rella-public-analytics-v1", action: "page_view",
        navigationId: publicAnalyticsNavigationId, pageGroup: "napa",
        source: publicAnalyticsSource.source, medium: publicAnalyticsSource.medium,
      }, publicAnalyticsOrigin);
      publicAnalyticsSent = true;
    } catch (_error) {
      disposePublicAnalytics(true);
    }
  });

  function createRevocationHandle() {
    var bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    var binary = "";
    for (var i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return "rvh_" + btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }

  function ensureRevocationHandle() {
    var persisted = readRevocationHandle();
    var rotatingAfterDenial = requiresNewRevocationHandle;
    var predecessor = rotatingAfterDenial
      ? (revocationPredecessorHandle || persisted)
      : null;
    var candidate = rotatingAfterDenial || !persisted
      ? createRevocationHandle()
      : persisted;
    if (predecessor && candidate === predecessor) return null;
    writeCookie(revocationHandleCookie + "=" +
      candidate + "; Max-Age=2592000" +
      revocationHandleAttributes);
    persisted = readRevocationHandle();
    if (persisted !== candidate) {
      currentRevocationHandle = persisted;
      return null;
    }
    currentRevocationHandle = candidate;
    if (rotatingAfterDenial) {
      revocationPredecessorHandle = predecessor;
    }
    requiresNewRevocationHandle = false;
    return candidate;
  }

  function ensureRevocationPreflightHandle() {
    var persisted = readRevocationHandle();
    if (persisted) return persisted;
    var candidate = createRevocationHandle();
    writeCookie(revocationHandleCookie + "=" +
      candidate + "; Max-Age=2592000" +
      revocationHandleAttributes);
    persisted = readRevocationHandle();
    currentRevocationHandle = persisted;
    return persisted === candidate ? candidate : null;
  }

  function cancelDenialRetry() {
    denialRetryGeneration += 1;
    if (denialRetryTimer !== null) clearTimeout(denialRetryTimer);
    denialRetryTimer = null;
    denialRetryAttempt = 0;
  }

  function denialScopeSnapshot() {
    return {
      generation: denialRetryGeneration,
      version: consentVersion,
      consent: currentConsent,
      receipt: readCookie(consentChoiceCookie),
      handle: readRevocationHandle(),
      sentinel: readCookie(deniedSentinel),
    };
  }

  function denialScopeMatches(snapshot, checkSentinel) {
    return snapshot && revocationPending &&
      snapshot.generation === denialRetryGeneration &&
      snapshot.version === consentVersion && snapshot.consent === currentConsent &&
      snapshot.receipt === readCookie(consentChoiceCookie) &&
      snapshot.handle === readRevocationHandle() &&
      (checkSentinel === false || snapshot.sentinel === readCookie(deniedSentinel));
  }

  function scheduleDenialRetry(snapshot) {
    if (denialRetryTimer !== null || !denialScopeMatches(snapshot)) return;
    var delay = Math.min(30000, 1000 * Math.pow(2, denialRetryAttempt));
    denialRetryAttempt += 1;
    denialRetryTimer = setTimeout(function () {
      if (snapshot.generation !== denialRetryGeneration) return;
      denialRetryTimer = null;
      if (denialScopeMatches(snapshot)) queueDeniedWithdrawal(snapshot);
    }, delay);
  }

  function readConsentedClick() {
    var incoming = new URLSearchParams(location.search);
    var paidClickEntries = [];
    paidClickNames.forEach(function (key) {
      incoming.getAll(key).forEach(function (value) {
        paidClickEntries.push({ key: key, value: value.trim() });
      });
    });
    if (paidClickEntries.some(function (entry) {
      return !paidClickValuePattern.test(entry.value);
    })) return {};
    // GCLID + GBRAID may describe one Google arrival. Prefer GCLID for the
    // existing single-click uploader; duplicate fields and other pairs fail closed.
    if (paidClickEntries.length === 2 &&
        paidClickEntries[0].key === "gclid" && paidClickEntries[1].key === "gbraid") {
      paidClickEntries = [paidClickEntries[0]];
    }
    if (paidClickEntries.length !== 1) return {};
    var consentedClick = {};
    consentedClick[paidClickEntries[0].key] =
      paidClickEntries[0].value.slice(0, 200);
    ["campaignid", "adgroupid"].forEach(function (key) {
      var values = incoming.getAll(key);
      if (values.length !== 1) return;
      var value = values[0].trim();
      if (/^\d{1,30}$/.test(value)) consentedClick[key] = value;
    });
    Object.keys(aliases).forEach(function (alias) {
      var values = incoming.getAll(alias);
      if (values.length !== 1) return;
      var value = values[0].trim();
      var key = aliases[alias];
      if (value && /^\d{1,30}$/.test(value) && !consentedClick[key]) {
        consentedClick[key] = value;
      }
    });
    return consentedClick;
  }

  function readConsentedSource() {
    if ([click.gclid, click.gbraid, click.wbraid].filter(Boolean).length === 1) {
      return { sourceEvidence: "google_click", utm_source: "google", utm_medium: "cpc" };
    }
    var incoming = new URLSearchParams(location.search);
    var fields = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
    var other = { sourceEvidence: "utm", utm_source: "other", utm_medium: "unknown" };
    if (fields.some(function (field) { return incoming.has(field); })) {
      if (fields.some(function (field) { return incoming.getAll(field).length > 1; })) return other;
      var aliases = {
        fb: "facebook", "facebook.com": "facebook",
        ig: "instagram", "instagram.com": "instagram",
        gbp: "google_business_profile", gmb: "google_business_profile",
        "linkedin.com": "linkedin",
      };
      var rawSource = (incoming.get("utm_source") || "other").trim().toLowerCase();
      var source = aliases[rawSource] || rawSource;
      var medium = (incoming.get("utm_medium") || "unknown").trim().toLowerCase().replace(/-/g, "_");
      var sources = [
        "google", "google_business_profile", "bing", "yahoo", "duckduckgo",
        "facebook", "instagram", "tiktok", "youtube", "linkedin", "email",
        "newsletter", "sms", "partner", "referral", "other", "direct_or_unknown",
      ];
      var media = ["cpc", "ppc", "paid_search", "organic", "paid_social", "social", "email", "sms", "referral", "none", "unknown"];
      if (sources.indexOf(source) === -1 || media.indexOf(medium) === -1 || source === "direct_or_unknown") return other;
      if (source === "google" && ["gbp", "gmb", "google_business_profile"].indexOf(
        (incoming.get("utm_campaign") || "").trim().toLowerCase(),
      ) !== -1) source = "google_business_profile";
      return { sourceEvidence: "utm", utm_source: source, utm_medium: medium };
    }
    // Rejected explicit identifiers must not be silently counted as organic.
    if (paidClickNames.some(function (field) { return incoming.has(field); })) return other;
    var direct = { sourceEvidence: "direct_or_unknown", utm_source: "direct_or_unknown", utm_medium: "none" };
    var referrer;
    try { referrer = new URL(document.referrer || ""); } catch (_error) { return direct; }
    if (["http:", "https:"].indexOf(referrer.protocol) === -1 || referrer.username || referrer.password) return direct;
    var host = referrer.hostname.toLowerCase();
    if (["experiencerella.com", "rellaweightloss.com"].some(function (domain) {
      return host === domain || host.endsWith("." + domain);
    })) return direct;
    var searchHosts = [
      ["google.com", "google"], ["google.ca", "google"], ["google.co.uk", "google"],
      ["google.com.au", "google"], ["google.de", "google"], ["google.fr", "google"],
      ["google.co.in", "google"], ["google.co.jp", "google"],
      ["bing.com", "bing"], ["yahoo.com", "yahoo"], ["duckduckgo.com", "duckduckgo"],
    ];
    for (var i = 0; i < searchHosts.length; i += 1) {
      var domain = searchHosts[i][0];
      var searchSource = searchHosts[i][1];
      if (host === domain || host === "www." + domain || (searchSource === "yahoo" && host === "search.yahoo.com")) {
        return { sourceEvidence: "referrer", utm_source: searchSource, utm_medium: "organic" };
      }
    }
    var social = ["facebook", "instagram", "tiktok", "youtube", "linkedin"];
    for (var j = 0; j < social.length; j += 1) {
      var socialDomain = social[j] + ".com";
      if (host === socialDomain || host.endsWith("." + socialDomain)) {
        return { sourceEvidence: "referrer", utm_source: social[j], utm_medium: "social" };
      }
    }
    return { sourceEvidence: "referrer", utm_source: "other", utm_medium: "referral" };
  }

  function bookingLinks() {
    return document.querySelectorAll(
      'a.js-book[href^="https://book.experiencerella.com/"],a.js-book[href^="https://dashboard.boulevard.io/booking/businesses/a12f397a-6db3-4b18-bc34-01f02dfb7216/"],a[data-rella-napa-booking="first-party"]',
    );
  }

  function clearBookingLinkAttribution() {
    bookingLinks()
      .forEach(function (link) {
        try {
          var current = new URL(link.href);
          var isFirstParty = (
            current.protocol === "https:" &&
            current.hostname === "book.experiencerella.com"
          );
          var isNapaBoulevard = (
            current.protocol === "https:" &&
            current.hostname === "dashboard.boulevard.io" &&
            current.pathname.indexOf(
              "/booking/businesses/a12f397a-6db3-4b18-bc34-01f02dfb7216/",
            ) === 0 &&
            current.searchParams.get("locationId") ===
              "91eba843-57fb-49e9-8505-431d501ffec7" &&
            current.searchParams.get("visitType") === "SELF_VISIT"
          );
          if (!isFirstParty && !isNapaBoulevard) return;
          var target = new URL(bookingUrl);
          if (isFirstParty) {
            current.searchParams.forEach(function (value, key) {
              if (
                removable.indexOf(key) === -1 &&
                !target.searchParams.has(key)
              ) {
                target.searchParams.append(key, value);
              }
            });
          }
          var cleanHref = target.toString();
          if (link.href !== cleanHref) link.href = cleanHref;
          if (typeof link.setAttribute === "function") {
            link.setAttribute("data-rella-napa-booking", "first-party");
          }
        } catch (_error) {
          // Leave malformed third-party markup untouched.
        }
      });
  }

  function stripStoredAttribution() {
    clearBookingLinkAttribution();
    var clean = new URL(location.href);
    removable.forEach(function (key) {
      clean.searchParams.delete(key);
    });
    history.replaceState({}, "", clean.toString());
  }

  function postAttribution(payload, requestController) {
    var controller = requestController || new AbortController();
    var timeout = setTimeout(function () {
      controller.abort();
    }, attributionRequestTimeoutMs);
    return fetch("https://book.experiencerella.com/api/booking-v2/attribution", {
      method: "POST",
      credentials: "include",
      keepalive: true,
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(function (response) {
      return response.ok ? response.json() : null;
    }).finally(function () {
      clearTimeout(timeout);
    });
  }

  function queueRequest(work) {
    requestQueue = requestQueue.then(work, work);
  }

  function consentStillGranted() {
    return readConsentChoice() === "granted" &&
      (explicitSourceChoice || (hasSourceChoice() && hasAnalyticsChoice()));
  }

  function grantContextMatches(snapshot) {
    return snapshot && readConsentChoice() === "granted" &&
      readCookie(consentChoiceCookie) === snapshot.receipt &&
      readRevocationHandle() === snapshot.handle &&
      readCookie(sourceChoiceCookie) === snapshot.purpose &&
      snapshot.purpose === snapshot.receipt + "." + snapshot.handle;
  }

  function queueGrantedCapture(version, queueKey) {
    var clickIdCount = [click.gclid, click.gbraid, click.wbraid]
      .filter(Boolean).length;
    if (revocationPending) return;
    if (!sourceTouch || !consentStillGranted()) return;
    if (
      requiresNewRevocationHandle &&
      !revocationPredecessorHandle &&
      !readRevocationHandle()
    ) {
      if (!ensureRevocationPreflightHandle()) {
        if (lastGrantedKey === queueKey) lastGrantedKey = null;
        return;
      }
      revocationPending = true;
      queueDeniedWithdrawal();
      return;
    }
    var revocationHandle = ensureRevocationHandle();
    if (!revocationHandle) {
      if (lastGrantedKey === queueKey) lastGrantedKey = null;
      return;
    }
    // A prior denial is already durably acknowledged before this successor
    // handle is created. Bind the wider purpose to this exact receipt/handle.
    var freshAnalyticsChoice = explicitSourceChoice;
    if (!clearDeniedSentinel() || !persistSourceChoice(revocationHandle) ||
      (freshAnalyticsChoice ? !persistAnalyticsChoice(revocationHandle) : !hasAnalyticsChoice())) {
      explicitSourceChoice = false;
      clearSourceChoice();
      disposePublicAnalytics(true);
      setConsent("denied");
      showConsentPanel(false);
      setUiStatus("Measurement remains off because this browser did not save your choice.");
      return;
    }
    explicitSourceChoice = false;
    var grantSnapshot = {
      receipt: readCookie(consentChoiceCookie),
      handle: revocationHandle,
      purpose: readCookie(sourceChoiceCookie),
    };
    var payload = {
      location: locationCode,
      consentAdUserData: "granted",
      revocationHandle: revocationHandle,
    };
    if (revocationPredecessorHandle) {
      payload.revocationPredecessorHandle = revocationPredecessorHandle;
    }
    Object.keys(click).forEach(function (key) {
      payload[key] = click[key];
    });
    Object.keys(sourceTouch).forEach(function (key) {
      payload[key] = sourceTouch[key];
    });
    capturePending = true;
    captureAcknowledged = false;
    acknowledgedGrant = null;
    queueRequest(function () {
      if (
        version !== consentVersion ||
        currentConsent !== "granted" ||
        !consentStillGranted() ||
        !grantContextMatches(grantSnapshot)
      ) {
        if (lastGrantedKey === queueKey) lastGrantedKey = null;
        if (version === consentVersion) capturePending = false;
        syncChoiceFromCookie();
        if (version === consentVersion && currentConsent === "granted") {
          if (grantContextMatches(grantSnapshot)) disposePublicAnalytics(true);
          showConsentPanel(false);
          setUiStatus("Optional measurement could not connect. You can still book.");
        }
        return;
      }
      if (readRevocationHandle() !== revocationHandle) {
        if (lastGrantedKey === queueKey) lastGrantedKey = null;
        return;
      }
      var controller = new AbortController();
      activeGrantController = controller;
      return postAttribution(payload, controller).then(function (result) {
        if (
          version !== consentVersion ||
          currentConsent !== "granted" ||
          !consentStillGranted() ||
          !grantContextMatches(grantSnapshot) ||
          !result ||
          !result.ok ||
          typeof result.attributionId !== "string" ||
          !result.attributionId.trim() ||
          result.consentAdUserData !== "granted" ||
          (clickIdCount === 1
            ? result.clickIdentifiersStored !== true
            : result.sourceStored !== true || result.clickIdentifiersStored !== false)
        ) {
          if (lastGrantedKey === queueKey) lastGrantedKey = null;
          if (!consentStillGranted()) syncChoiceFromCookie();
          if (version === consentVersion && currentConsent === "granted") {
            if (grantContextMatches(grantSnapshot)) disposePublicAnalytics(true);
            showConsentPanel(false);
            setUiStatus("Optional measurement could not connect. You can still book.");
          }
          return;
        }
        revocationPredecessorHandle = null;
        if (readCookie(deniedSentinel) === "1" && !clearDeniedSentinel()) {
          if (lastGrantedKey === queueKey) lastGrantedKey = null;
          verifiedLocalGrant = false;
          setConsent("denied");
          return;
        }
        verifiedLocalGrant = false;
        captureAcknowledged = true;
        acknowledgedGrant = grantSnapshot;
        notifyOtherTabs("grant_acknowledged");
        stripStoredAttribution();
        startPublicAnalytics();
        hideConsentPanel(false);
      }).catch(function () {
        if (lastGrantedKey === queueKey) lastGrantedKey = null;
        if (version === consentVersion && currentConsent === "granted") {
          if (grantContextMatches(grantSnapshot)) disposePublicAnalytics(true);
          showConsentPanel(false);
          setUiStatus("Optional measurement could not connect. You can still book.");
        }
        // Booking remains available. Never log or forward attribution values.
      }).finally(function () {
        if (activeGrantController === controller) activeGrantController = null;
        if (version === consentVersion) capturePending = false;
      });
    });
  }

  function reconcileStaleDenial() {
    withdrawalQueued = false;
    syncChoiceFromCookie();
    // A new explicit choice still needs its own durable denial preflight.
    if (revocationPending) queueDeniedWithdrawal();
  }

  function queueDeniedWithdrawal(retrySnapshot) {
    if (!revocationPending || withdrawalQueued) return;
    var snapshot = retrySnapshot || denialScopeSnapshot();
    withdrawalQueued = true;
    queueRequest(function () {
      if (!revocationPending) {
        withdrawalQueued = false;
        return;
      }
      if (!denialScopeMatches(snapshot)) {
        reconcileStaleDenial();
        return;
      }
      // The denial body is attribution-free. A persisted opaque handle lets the
      // server revoke a committed grant even if its response cookies were lost.
      var attemptedRevocationHandle = snapshot.handle;
      if (!attemptedRevocationHandle && currentConsent === "granted") {
        attemptedRevocationHandle = ensureRevocationPreflightHandle();
        if (!attemptedRevocationHandle) {
          withdrawalQueued = false;
          scheduleDenialRetry(snapshot);
          return;
        }
        snapshot.handle = attemptedRevocationHandle;
      }
      currentRevocationHandle = attemptedRevocationHandle;
      var denialPayload = {
        location: locationCode,
        consentAdUserData: "denied",
      };
      if (attemptedRevocationHandle) {
        denialPayload.revocationHandle = attemptedRevocationHandle;
      }
      return postAttribution(denialPayload).then(function (result) {
        if (!denialScopeMatches(snapshot, false)) {
          reconcileStaleDenial();
          return;
        }
        if (
          !result ||
          !result.ok ||
          result.consentAdUserData !== "denied" ||
          result.clickIdentifiersStored !== false ||
          result.revocationFinalized !== true ||
          typeof result.revoked !== "boolean"
        ) {
          withdrawalQueued = false;
          scheduleDenialRetry(snapshot);
          return;
        }
        revocationPending = false;
        withdrawalQueued = false;
        // Never delete shared handle state in an async acknowledgement. Retain
        // the tombstoned handle; a later explicit grant replaces it with a new,
        // read-back-verified value before capture.
        currentRevocationHandle = readRevocationHandle();
        revocationPredecessorHandle = attemptedRevocationHandle;
        requiresNewRevocationHandle = true;
        cancelDenialRetry();
        denialRetryAttempt = 0;
        if (currentConsent === "granted") {
          var grantedKey = "granted:" + consentVersion + ":after-revocation";
          if (lastGrantedKey !== grantedKey) {
            lastGrantedKey = grantedKey;
            queueGrantedCapture(consentVersion, grantedKey);
          }
        }
      }).catch(function () {
        withdrawalQueued = false;
        scheduleDenialRetry(snapshot);
        // Keep booking available; the deny marker blocks reuse while retrying.
      });
    });
  }

  function setConsent(nextConsent) {
    if (nextConsent !== currentConsent) {
      cancelDenialRetry();
      currentConsent = nextConsent;
      consentVersion += 1;
    }
    captureAcknowledged = false;
    acknowledgedGrant = null;
    capturePending = false;
    if (nextConsent === "granted") {
      click = readConsentedClick();
      sourceTouch = readConsentedSource();
      if (!publicAnalyticsSource) publicAnalyticsSource = analyticsSourceSnapshot(sourceTouch);
    } else {
      var clearRemoteAnalytics = nextConsent === "denied" ||
        Boolean(publicAnalyticsFrame || readCookie(analyticsChoiceCookie));
      disposePublicAnalytics(clearRemoteAnalytics);
      publicAnalyticsSource = null;
      click = {};
      sourceTouch = null;
      if (activeGrantController) activeGrantController.abort();
    }
    if (nextConsent === "denied") {
      verifiedLocalGrant = false;
      explicitSourceChoice = false;
      clearSourceChoice();
      setDeniedSentinel();
      revocationPending = true;
      if (activeGrantController) activeGrantController.abort();
      // Withdrawal removes source identifiers immediately. They must not
      // survive in history and be re-read after a later grant.
      stripStoredAttribution();
    }
    // Query parameters are never a consent signal for the booking app. Keep
    // every handoff link clean even when capture fails and undercounts.
    clearBookingLinkAttribution();
    if (revocationPending) {
      queueDeniedWithdrawal();
      return;
    }
    if (nextConsent === "granted") {
      var queueKey = nextConsent + ":" + consentVersion;
      if (lastGrantedKey === queueKey) return;
      lastGrantedKey = queueKey;
      queueGrantedCapture(consentVersion, queueKey);
    }
  }

  function setUiStatus(message) {
    if (!consentUi) return;
    consentUi.status.textContent = message || "";
  }

  function hideConsentPanel(moveFocus) {
    if (!consentUi) return;
    var shouldMoveFocus = Boolean(moveFocus);
    if (
      !shouldMoveFocus &&
      document.activeElement &&
      typeof consentUi.panel.contains === "function"
    ) {
      shouldMoveFocus = consentUi.panel.contains(document.activeElement);
    }
    consentUi.panel.hidden = true;
    consentUi.reopen.hidden = false;
    consentUi.reopen.setAttribute("aria-expanded", "false");
    if (shouldMoveFocus && typeof consentUi.reopen.focus === "function") {
      consentUi.reopen.focus();
    }
  }

  function showConsentPanel(moveFocus) {
    if (!consentUi) return;
    var shouldMoveFocus = Boolean(moveFocus) ||
      document.activeElement === consentUi.reopen;
    consentUi.panel.hidden = false;
    consentUi.reopen.hidden = true;
    consentUi.reopen.setAttribute("aria-expanded", "true");
    consentUi.deny.textContent = currentConsent === "granted"
      ? "Turn off"
      : "No thanks";
    setUiStatus("");
    if (shouldMoveFocus && typeof consentUi.allow.focus === "function") {
      consentUi.allow.focus();
    }
  }

  function syncConsentUi() {
    if (!consentUi) return;
    if (readConsentChoice() === "unknown" ||
      (readConsentChoice() === "granted" && (!hasSourceChoice() || !hasAnalyticsChoice()))) showConsentPanel(false);
    else hideConsentPanel(false);
  }

  function consentUiIsRelevant() {
    return true;
  }

  function applyConsentChoice(choice) {
    if (choice === "denied") verifiedLocalGrant = false;
    if (choice === "granted") {
      explicitSourceChoice = true;
      if (currentConsent === "granted") {
        consentVersion += 1;
        lastGrantedKey = null;
        if (activeGrantController) activeGrantController.abort();
      }
    }
    var persisted = persistConsentChoice(choice);
    if (choice === "granted" && !persisted) {
      verifiedLocalGrant = false;
      setConsent("denied");
      showConsentPanel(false);
      setUiStatus(
        "Measurement remains off because this browser did not save your choice.",
      );
      notifyOtherTabs("denied");
      return;
    }
    if (choice === "granted") verifiedLocalGrant = true;
    setConsent(choice);
    if (!persisted) {
      showConsentPanel(false);
      setUiStatus(
        "Measurement is off. This browser may ask for your choice again.",
      );
      notifyOtherTabs("denied");
      return;
    }
    hideConsentPanel(true);
    notifyOtherTabs(choice);
  }

  function appendTextElement(parent, tagName, className, textValue) {
    var element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = textValue;
    parent.appendChild(element);
    return element;
  }

  function renderConsentUi() {
    if (
      consentUi ||
      !consentUiIsRelevant() ||
      typeof document.createElement !== "function" ||
      !document.body
    ) return;

    var style = document.createElement("style");
    style.id = "rella-napa-aesthetics-consent-styles";
    style.textContent = [
      "#rella-napa-aesthetics-consent-banner[hidden],#rella-napa-aesthetics-consent-reopen[hidden]{display:none!important}",
      "#rella-napa-aesthetics-consent-banner,#rella-napa-aesthetics-consent-reopen{box-sizing:border-box;font-family:inherit}",
      "#rella-napa-aesthetics-consent-banner{position:fixed;z-index:2147483000;right:18px;bottom:18px;width:min(356px,calc(100vw - 28px));max-height:calc(100vh - 36px);max-block-size:calc(100dvh - 36px);overflow-y:auto;overscroll-behavior:contain;padding:16px;border:1px solid rgba(74,45,42,.18);border-radius:14px;background:#fffaf4;color:#302725;box-shadow:0 14px 38px rgba(45,31,29,.18);overflow-wrap:anywhere;-webkit-overflow-scrolling:touch}",
      ".rella-napa-aesthetics-consent__title{margin:0;color:#302725;font-size:19px;line-height:1.2;font-weight:750}",
      ".rella-napa-aesthetics-consent__copy{margin:8px 0 0;color:#574b48;font-size:13.5px;line-height:1.45}",
      ".rella-napa-aesthetics-consent__copy a{color:#7d3e39;font-weight:700;text-decoration:underline;text-underline-offset:2px}",
      ".rella-napa-aesthetics-consent__actions{display:flex;gap:8px;margin-top:12px}",
      ".rella-napa-aesthetics-consent__button{min-height:42px;flex:1;padding:8px 13px;border:1px solid #9c4f49;border-radius:999px;font:inherit;font-size:13.5px;font-weight:750;cursor:pointer}",
      ".rella-napa-aesthetics-consent__button--allow{background:#9c4f49;color:#fff}",
      ".rella-napa-aesthetics-consent__button--deny{background:transparent;color:#713d38}",
      ".rella-napa-aesthetics-consent__button:focus-visible,#rella-napa-aesthetics-consent-reopen:focus-visible,.rella-napa-aesthetics-consent__copy a:focus-visible{outline:3px solid #302725;outline-offset:3px}",
      ".rella-napa-aesthetics-consent__status{min-height:0;margin:8px 0 0;color:#713d38;font-size:12.5px;font-weight:650;line-height:1.4}",
      ".rella-napa-aesthetics-consent__status:empty{display:none}",
      "#rella-napa-aesthetics-consent-reopen{position:fixed;z-index:2147483000;right:16px;bottom:16px;min-height:40px;padding:8px 14px;border:1px solid rgba(74,45,42,.2);border-radius:999px;background:#fffaf4;color:#713d38;box-shadow:0 8px 24px rgba(45,31,29,.15);font:inherit;font-size:12.5px;font-weight:750;cursor:pointer}",
      "@media(max-width:640px){#rella-napa-aesthetics-consent-banner{right:calc(14px + env(safe-area-inset-right));bottom:calc(82px + env(safe-area-inset-bottom));width:min(356px,calc(100vw - 28px - env(safe-area-inset-left) - env(safe-area-inset-right)));max-height:calc(100vh - 110px - env(safe-area-inset-top) - env(safe-area-inset-bottom));max-block-size:calc(100dvh - 110px - env(safe-area-inset-top) - env(safe-area-inset-bottom));padding:15px;border-radius:14px}.rella-napa-aesthetics-consent__button{width:100%}#rella-napa-aesthetics-consent-reopen{right:calc(14px + env(safe-area-inset-right));bottom:calc(82px + env(safe-area-inset-bottom))}}",
      "@media(prefers-reduced-motion:no-preference){#rella-napa-aesthetics-consent-banner,#rella-napa-aesthetics-consent-reopen{animation:rella-napa-aesthetics-consent-in .22s ease-out}@keyframes rella-napa-aesthetics-consent-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}}",
    ].join("");
    (document.head || document.body).appendChild(style);

    var panel = document.createElement("section");
    panel.id = "rella-napa-aesthetics-consent-banner";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", "rella-napa-aesthetics-consent-title");
    panel.setAttribute("aria-describedby", "rella-napa-aesthetics-consent-copy");

    var title = appendTextElement(
      panel,
      "h2",
      "rella-napa-aesthetics-consent__title",
      "Help us measure our ads?",
    );
    title.id = "rella-napa-aesthetics-consent-title";
    var copy = document.createElement("p");
    copy.id = "rella-napa-aesthetics-consent-copy";
    copy.className = "rella-napa-aesthetics-consent__copy";
    copy.textContent =
      "Accept cookies for Google Analytics visit counts and to understand how you found Rella and booked. Booking and care are unchanged. ";
    var privacy = document.createElement("a");
    privacy.href = "https://experiencerella.com/privacy-policy/";
    privacy.textContent = "Privacy policy";
    copy.appendChild(privacy);
    panel.appendChild(copy);

    var actions = document.createElement("div");
    actions.className = "rella-napa-aesthetics-consent__actions";
    var allow = document.createElement("button");
    allow.id = "rella-napa-aesthetics-consent-allow";
    allow.type = "button";
    allow.className =
      "rella-napa-aesthetics-consent__button rella-napa-aesthetics-consent__button--allow";
    allow.textContent = "Allow";
    var deny = document.createElement("button");
    deny.id = "rella-napa-aesthetics-consent-deny";
    deny.type = "button";
    deny.className =
      "rella-napa-aesthetics-consent__button rella-napa-aesthetics-consent__button--deny";
    deny.textContent = "No thanks";
    actions.appendChild(allow);
    actions.appendChild(deny);
    panel.appendChild(actions);
    var status = appendTextElement(
      panel,
      "p",
      "rella-napa-aesthetics-consent__status",
      "",
    );
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    var reopen = document.createElement("button");
    reopen.id = "rella-napa-aesthetics-consent-reopen";
    reopen.type = "button";
    reopen.textContent = "Cookie choices";
    reopen.setAttribute("aria-controls", panel.id);
    reopen.setAttribute("aria-expanded", "false");

    allow.addEventListener("click", function () {
      applyConsentChoice("granted");
    });
    deny.addEventListener("click", function () {
      applyConsentChoice("denied");
    });
    reopen.addEventListener("click", function () {
      showConsentPanel(true);
    });
    panel.addEventListener("keydown", function (event) {
      if (
        event &&
        event.key === "Escape" &&
        currentConsent !== "unknown"
      ) {
        hideConsentPanel(true);
      }
    });

    document.body.appendChild(panel);
    document.body.appendChild(reopen);
    consentUi = {
      allow: allow,
      deny: deny,
      panel: panel,
      reopen: reopen,
      status: status,
    };
    syncConsentUi();
  }

  function onDomReady(work) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", work, { once: true });
    } else {
      work();
    }
  }

  function maintainCleanBookingLinks() {
    clearBookingLinkAttribution();
    if (typeof MutationObserver !== "function" || !document.body) return;
    var observer = new MutationObserver(function () {
      clearBookingLinkAttribution();
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["href"],
      childList: true,
      subtree: true,
    });
  }

  // Neither navigation nor a second tap depends on the outcome of analytics.
  // Keep links clean even if another script mutates a URL immediately before a tap.
  document.addEventListener("click", clearBookingLinkAttribution, true);

  function syncChoiceFromCookie() {
    var savedChoice = readConsentChoice();
    var effectiveConsent = savedChoice;
    if (savedChoice === "granted" && !explicitSourceChoice &&
      (!hasSourceChoice() || !hasAnalyticsChoice())) {
      effectiveConsent = hasSourceChoice() ? "unknown"
        : readCookie(sourceChoiceCookie) ? "denied" : "unknown";
    }
    var denialMarkerPresent = readCookie(deniedSentinel) === "1";
    if (denialMarkerPresent) revocationPending = true;
    if (
      savedChoice === "granted" &&
      denialMarkerPresent &&
      !verifiedLocalGrant
    ) {
      effectiveConsent = "denied";
    } else if (savedChoice === "unknown" && readRevocationHandle()) {
      effectiveConsent = "denied";
    }
    if (
      savedChoice === "granted" &&
      !denialMarkerPresent &&
      !verifiedLocalGrant
    ) {
      revocationPending = false;
      cancelDenialRetry();
    }
    if (!consentInitialized || effectiveConsent !== currentConsent) {
      consentInitialized = true;
      setConsent(effectiveConsent);
    }
    if (!consentUi && document.readyState !== "loading") renderConsentUi();
    syncConsentUi();
  }

  function notifyOtherTabs(choice) {
    if (
      !consentChannel ||
      (choice !== "denied" && choice !== "grant_acknowledged")
    ) return;
    try {
      consentChannel.postMessage({
        denialRequested: choice === "denied",
        grantAcknowledged: choice === "grant_acknowledged",
        version: 1,
      });
    } catch (_error) {
      // Focus, pageshow, and visibility checks remain as the fallback.
    }
  }

  if (typeof BroadcastChannel === "function") {
    try {
      consentChannel = new BroadcastChannel("rella_napa_aesthetics_consent_v1");
      consentChannel.addEventListener("message", function (event) {
        if (event && event.data && event.data.grantAcknowledged === true) {
          syncChoiceFromCookie();
          return;
        }
        if (event && event.data && event.data.denialRequested === true) {
          var persisted = persistConsentChoice("denied");
          setConsent("denied");
          if (persisted) hideConsentPanel(false);
          else showConsentPanel(false);
          return;
        }
        // Grant is never accepted from a message. Tabs re-read grants only on
        // their existing focus, pageshow, and visibility boundaries.
      });
    } catch (_error) {
      consentChannel = null;
    }
  }

  if (typeof window.addEventListener === "function") {
    window.addEventListener("focus", syncChoiceFromCookie);
    window.addEventListener("pageshow", syncChoiceFromCookie);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "hidden") syncChoiceFromCookie();
  });

  syncChoiceFromCookie();
  onDomReady(function () {
    renderConsentUi();
    maintainCleanBookingLinks();
    startPublicAnalytics();
  });
})();
