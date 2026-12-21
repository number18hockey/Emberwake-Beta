(function () {
  "use strict";

  const apiBase = String(window.EMBERWAKE_API_BASE || "").replace(/\/+$/, "");
  const enabled = window.EMBERWAKE_API_ENABLED === true || !!apiBase;
  const tokenKey = "ew.account.token";
  const gameUrl = "Emberwake-75f1e40f95fe5686feb803bc93bc3a3ffcff8004/Emberwake-1/Emberwake.html";
  const byId = id => document.getElementById(id);
  let state = { profile: null, cosmetics: null, worlds: [] };

  async function request(path, method, body, auth) {
    if (!enabled) throw new Error("The Emberwake account service has not been configured for this website.");
    const token = localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey) || "";
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth !== false && token) headers.Authorization = "Bearer " + token;
    let response;
    try {
      response = await fetch((apiBase || "") + "/api/" + path, {
        method: method || (body === undefined ? "GET" : "POST"),
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store"
      });
    } catch (error) {
      throw new Error("The Emberwake account service could not be reached.");
    }
    let data;
    try {
      data = await response.json();
    } catch (error) {
      throw new Error("The account service returned an unreadable response.");
    }
    if (!response.ok) {
      const failure = new Error(data && typeof data.error === "string" ? data.error : "The account request failed.");
      failure.status = response.status;
      throw failure;
    }
    return data;
  }

  function note(message, isError) {
    const target = byId("hub-account-note");
    target.textContent = message || "";
    target.classList.toggle("error", !!isError);
  }

  function addText(parent, tag, text, className) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    parent.appendChild(el);
    return el;
  }

  function clearList(target, emptyMessage) {
    target.replaceChildren();
    if (emptyMessage) addText(target, "li", emptyMessage, "hub-muted");
  }

  function showSignedOut() {
    byId("hub-auth").hidden = false;
    byId("hub-dashboard").hidden = true;
    clearList(byId("hub-cosmetics"), "Sign in to view your wardrobe.");
    clearList(byId("hub-owned-worlds"), "Sign in to view your saved worlds.");
    state.profile = null;
    state.cosmetics = null;
    state.worlds = [];
  }

  function gameLink(query) {
    return gameUrl + (query ? "?" + query : "");
  }

  function renderCosmetics() {
    const target = byId("hub-cosmetics");
    clearList(target);
    const cosmetics = state.cosmetics;
    if (!cosmetics || !cosmetics.catalog.length) {
      clearList(target, "No cosmetics are available.");
      return;
    }
    for (const item of cosmetics.catalog) {
      const row = document.createElement("li");
      row.className = "hub-row";
      const equipped = cosmetics.equipped[item.kind] === item.index;
      addText(row, "strong", item.name + " · " + item.kind.toUpperCase());
      addText(row, "p", item.price ? item.price + " Ember coins" : "Free", "hub-muted");
      const action = document.createElement("button");
      action.type = "button";
      action.className = "hub-button" + (equipped ? " secondary" : "");
      const owned = cosmetics.owned.includes(item.id);
      action.textContent = equipped ? "EQUIPPED" : owned ? "EQUIP" : item.price ? "BUY" : "UNLOCK";
      action.disabled = equipped;
      action.addEventListener("click", async function () {
        action.disabled = true;
        try {
          if (owned) {
            await request("cosmetics/equip", "POST", { cosmeticId: item.id });
            note(item.name + " equipped.");
          } else {
            await request("cosmetics/buy", "POST", { cosmeticId: item.id });
            note(item.name + " added to your wardrobe.");
          }
          await refreshDashboard();
        } catch (error) {
          note(error.message, true);
          action.disabled = false;
        }
      });
      const actions = document.createElement("div");
      actions.className = "hub-actions";
      actions.appendChild(action);
      row.appendChild(actions);
      target.appendChild(row);
    }
  }

  function renderWorlds() {
    const target = byId("hub-owned-worlds");
    clearList(target);
    if (!state.worlds.length) {
      clearList(target, "No cloud worlds yet. Sign in in-game to sync a world.");
      return;
    }
    for (const world of state.worlds) {
      const row = document.createElement("li");
      row.className = "hub-row";
      addText(row, "strong", world.name || "Untitled world");
      const saved = Number(world.savedAt);
      addText(row, "p", Number.isFinite(saved) && saved > 0
        ? "Last saved " + new Date(saved).toLocaleDateString()
        : "Cloud save available", "hub-muted");
      const actions = document.createElement("div");
      actions.className = "hub-actions";
      const play = document.createElement("a");
      play.className = "hub-button";
      play.href = gameLink("worldId=" + encodeURIComponent(world.id));
      play.textContent = "OPEN IN GAME";
      actions.appendChild(play);
      const publish = document.createElement("button");
      publish.className = "hub-button secondary";
      publish.type = "button";
      publish.textContent = world.isPublic ? "UNPUBLISH" : "PUBLISH";
      publish.addEventListener("click", async function () {
        publish.disabled = true;
        try {
          await request("worlds/publish", "POST", { worldId: world.id, isPublic: !world.isPublic });
          note(world.isPublic ? "World removed from the public gallery." : "World published to the public gallery.");
          await refreshDashboard();
          await loadGallery();
        } catch (error) {
          note(error.message, true);
          publish.disabled = false;
        }
      });
      actions.appendChild(publish);
      row.appendChild(actions);
      target.appendChild(row);
    }
  }

  async function loadGallery() {
    const target = byId("hub-world-gallery");
    if (!enabled) {
      clearList(target, "Public world gallery will appear when the account service is configured.");
      return;
    }
    try {
      const result = await request("worlds/gallery", "GET", undefined, false);
      clearList(target);
      if (!result.worlds.length) {
        clearList(target, "No players have published a world yet.");
        return;
      }
      for (const world of result.worlds) {
        const row = document.createElement("li");
        row.className = "hub-row";
        addText(row, "strong", world.name || "Untitled world");
        addText(row, "p", "By " + (world.owner || "Emberwake player"), "hub-muted");
        const actions = document.createElement("div");
        actions.className = "hub-actions";
        const open = document.createElement("a");
        open.className = "hub-button";
        open.href = gameLink("galleryWorld=" + encodeURIComponent(world.id));
        open.textContent = "PLAY A COPY";
        actions.appendChild(open);
        row.appendChild(actions);
        target.appendChild(row);
      }
    } catch (error) {
      clearList(target, error.message);
    }
  }

  async function loadAnnouncements() {
    const target = byId("hub-announcements");
    if (!enabled) {
      clearList(target, "Announcements will appear when the account service is configured.");
      return;
    }
    try {
      const result = await request("announcements", "GET", undefined, false);
      clearList(target);
      if (!result.announcements.length) {
        clearList(target, "No current announcements.");
        return;
      }
      for (const announcement of result.announcements) {
        const row = document.createElement("li");
        row.className = "hub-row";
        addText(row, "strong", announcement.title);
        if (announcement.date) addText(row, "p", announcement.date, "hub-muted");
        addText(row, "p", announcement.message);
        target.appendChild(row);
      }
    } catch (error) {
      clearList(target, error.message);
    }
  }

  async function refreshDashboard() {
    const [profileResult, social, daily, cosmetics, worlds] = await Promise.all([
      request("profile"),
      request("social"),
      request("daily-reward"),
      request("cosmetics"),
      request("worlds")
    ]);
    state.profile = profileResult.profile;
    state.cosmetics = cosmetics;
    state.worlds = worlds.worlds;
    byId("hub-auth").hidden = true;
    byId("hub-dashboard").hidden = false;
    byId("hub-username").textContent = "@" + profileResult.profile.username;
    byId("hub-display-name").value = profileResult.profile.displayName;
    byId("hub-bio").value = profileResult.profile.bio;
    byId("hub-coins").textContent = String(social.coins);
    const reward = byId("hub-daily-reward");
    reward.disabled = daily.claimed;
    reward.textContent = daily.claimed ? "DAILY REWARD CLAIMED" : "CLAIM " + daily.reward + " COINS";
    renderCosmetics();
    renderWorlds();
  }

  async function signIn(identity, password) {
    const result = await request("login", "POST", { username: identity, password }, false);
    localStorage.setItem(tokenKey, result.token);
    sessionStorage.removeItem(tokenKey);
    await refreshDashboard();
    note("Signed in. Your account data is ready on this device.");
  }

  byId("hub-show-register").addEventListener("click", function () {
    byId("hub-login").hidden = true;
    byId("hub-register").hidden = false;
    byId("hub-recovery").hidden = true;
  });
  byId("hub-show-login").addEventListener("click", function () {
    byId("hub-register").hidden = true;
    byId("hub-recovery").hidden = true;
    byId("hub-login").hidden = false;
  });
  byId("hub-show-recovery").addEventListener("click", function () {
    byId("hub-login").hidden = true;
    byId("hub-register").hidden = true;
    byId("hub-recovery").hidden = false;
  });
  byId("hub-recovery-back").addEventListener("click", function () {
    byId("hub-recovery").hidden = true;
    byId("hub-login").hidden = false;
  });
  byId("hub-recovery").addEventListener("submit", async function (event) {
    event.preventDefault();
    note("Requesting a password reset…");
    try {
      const result = await request("password/forgot", "POST", {
        email: byId("hub-recovery-email").value.trim()
      }, false);
      note(result.message || "If an account matches, a reset link will be sent.");
    } catch (error) {
      note(error.message, true);
    }
  });
  byId("hub-login").addEventListener("submit", async function (event) {
    event.preventDefault();
    note("Signing in…");
    try {
      await signIn(byId("hub-identity").value.trim(), byId("hub-password").value);
      byId("hub-password").value = "";
    } catch (error) {
      note(error.message, true);
    }
  });
  byId("hub-register").addEventListener("submit", async function (event) {
    event.preventDefault();
    if (byId("hub-register-password").value !== byId("hub-confirm-password").value) {
      note("The passwords do not match.", true);
      return;
    }
    note("Creating your account…");
    try {
      const result = await request("register", "POST", {
        username: byId("hub-register-name").value.trim(),
        email: byId("hub-email").value.trim(),
        password: byId("hub-register-password").value
      }, false);
      localStorage.setItem(tokenKey, result.token);
      await refreshDashboard();
      byId("hub-register-password").value = "";
      byId("hub-confirm-password").value = "";
      note("Account created. Your player profile is ready.");
    } catch (error) {
      note(error.message, true);
    }
  });
  byId("hub-profile-form").addEventListener("submit", async function (event) {
    event.preventDefault();
    note("Saving profile…");
    try {
      const result = await request("profile", "POST", {
        displayName: byId("hub-display-name").value.trim(),
        bio: byId("hub-bio").value.trim()
      });
      state.profile = result.profile;
      note("Profile saved.");
    } catch (error) {
      note(error.message, true);
    }
  });
  byId("hub-daily-reward").addEventListener("click", async function () {
    this.disabled = true;
    note("Claiming your daily reward…");
    try {
      await request("daily-reward/claim", "POST", {});
      await refreshDashboard();
      note("Daily Ember coin reward claimed.");
    } catch (error) {
      note(error.message, true);
      this.disabled = false;
    }
  });
  byId("hub-sign-out").addEventListener("click", async function () {
    try {
      await request("logout", "POST", {});
      note("Signed out. The session was revoked.");
    } catch (error) {
      note("Signed out on this device, but the service could not revoke the session: " + error.message, true);
    }
    localStorage.removeItem(tokenKey);
    sessionStorage.removeItem(tokenKey);
    showSignedOut();
  });

  if (!enabled) {
    byId("hub-service-message").textContent =
      "Accounts, rewards, cosmetics and cloud saves are disabled until an HTTPS game-service URL is configured. Local play remains available.";
    byId("hub-service-message").classList.add("hub-note", "error");
  }

  async function start() {
    if (enabled) {
      const token = localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey) || "";
      if (token) {
        try {
          await refreshDashboard();
        } catch (error) {
          if (error.status === 401) {
            localStorage.removeItem(tokenKey);
            sessionStorage.removeItem(tokenKey);
            showSignedOut();
          }
          note(error.message, true);
        }
      }
    }
    await Promise.all([loadGallery(), loadAnnouncements()]);
  }

  start();
})();
