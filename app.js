/* ==========================================================================
   Penguin — Multi-Page App Choreography, Neonwatty Phone Demos & APK Gateway
   CRITICAL RULE: Zero inline style mutations in animation resets — class
   toggling + textContent updates only for deterministic, glitch-free loops.
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const DIRECT_APK_GATEWAY =
    "https://yeydspjcnjvpxivgodmy.supabase.co/functions/v1/download-apk";
  let resolvedApkUrl = DIRECT_APK_GATEWAY;
  let resolvedApkName = "penguin-alpha.apk";
  let releaseCheckComplete = false;

  /* ------------------------------------------------------------------------
     1. Toast Helper
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById("siteToast");
  const toastTextEl = document.getElementById("siteToastText");
  let toastTimer = null;

  function showToast(message, durationMs = 3800) {
    if (!toastEl || !toastTextEl) return;
    window.clearTimeout(toastTimer);
    toastTextEl.textContent = message;
    toastEl.hidden = false;
    requestAnimationFrame(() => {
      toastEl.classList.add("is-visible");
    });

    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
      window.setTimeout(() => {
        if (!toastEl.classList.contains("is-visible")) {
          toastEl.hidden = true;
        }
      }, 260);
    }, durationMs);
  }

  /* ------------------------------------------------------------------------
     2. Scroll Hairline, Topbar Compact State & Reveal Observer
     ------------------------------------------------------------------------ */
  const scrollHairline = document.getElementById("scrollHairline");
  const topbar = document.getElementById("topbar");
  let scrollTicking = false;

  function updateOnScroll() {
    scrollTicking = false;
    const scrollY = window.scrollY || window.pageYOffset;
    const viewportH = window.innerHeight || 1;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportH);
    const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

    if (scrollHairline) {
      scrollHairline.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    if (topbar) {
      topbar.classList.toggle("is-compact", scrollY > 28);
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateOnScroll);
      }
    },
    { passive: true }
  );
  updateOnScroll();

  /* Mobile Drawer */
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");

  function closeMobileDrawer() {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute("aria-expanded", "false");
    mobileDrawer.hidden = true;
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileDrawer.hidden = expanded;
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileDrawer);
    });

    document.addEventListener("click", (e) => {
      if (!mobileDrawer.hidden && topbar && !topbar.contains(e.target)) {
        closeMobileDrawer();
      }
    });
  }

  /* Intersection Reveal */
  const revealTargets = Array.from(document.querySelectorAll(".reveal-up"));
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -28px 0px" }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-revealed"));
  }

  /* ------------------------------------------------------------------------
     3. Interactive Mini Bento Toggle (Home Page)
     ------------------------------------------------------------------------ */
  const miniModeButtons = Array.from(document.querySelectorAll("[data-mini-mode]"));
  const miniQuotaReadout = document.getElementById("miniQuotaReadout");
  if (miniModeButtons.length > 0 && miniQuotaReadout) {
    miniModeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.miniMode;
        miniModeButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        miniQuotaReadout.textContent =
          mode === "voice"
            ? "04:00 live voice left today · 2m friend reveal"
            : "10 / 10 anonymous chats left today · 15-msg reveal";
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Neonwatty Timer Queue Utility (Clean Cancellable State Loops)
     ------------------------------------------------------------------------ */
  function createTimerBag() {
    let timers = [];
    return {
      at(ms, fn) {
        const id = window.setTimeout(fn, ms);
        timers.push(id);
        return id;
      },
      typeText(startMs, stepMs, text, onUpdate) {
        for (let i = 1; i <= text.length; i++) {
          const slice = text.slice(0, i);
          this.at(startMs + i * stepMs, () => onUpdate(slice));
        }
        return startMs + text.length * stepMs;
      },
      clear() {
        timers.forEach((id) => window.clearTimeout(id));
        timers = [];
      }
    };
  }

  /* ------------------------------------------------------------------------
     5. HOME HERO 4-ACT LIVE APP PHONE CONTROLLER (#heroPhoneStage)
     ------------------------------------------------------------------------ */
  const heroStage = document.getElementById("heroPhoneStage");
  if (heroStage) {
    const heroBag = createTimerBag();
    const sceneTabs = Array.from(document.querySelectorAll(".scene-tab[data-scene]"));
    const playToggleBtn = document.getElementById("heroPlayToggle");
    const controlsWrap = document.getElementById("heroSceneControls");

    const elTypedName = document.getElementById("heroTypedName");
    const elDobVal = document.getElementById("heroDobValue");
    const elSearchTitle = document.getElementById("heroSearchTitle");
    const elSearchSub = document.getElementById("heroSearchSub");
    const elAnonCounter = document.getElementById("heroAnonCounter");
    const elAnonInput = document.getElementById("heroAnonInput");
    const elSheetTitle = document.getElementById("heroSheetTitle");
    const elFriendStatus = document.getElementById("heroFriendStatus");
    const elFriendInput = document.getElementById("heroFriendInput");

    const ALL_HERO_CLASSES = [
      "is-scene-0",
      "is-scene-1",
      "is-scene-2",
      "is-scene-3",
      "s0-step-1",
      "s0-step-2",
      "s0-step-3",
      "s0-step-4",
      "s0-tap-dob",
      "s0-age",
      "s0-photo-1",
      "s0-photo-2",
      "s0-photo-3",
      "s0-ready",
      "s0-tap-next",
      "s1-tap",
      "s1-searching",
      "s1-matched",
      "s2-tap-send",
      "s2-sent-1",
      "s2-peer-typing",
      "s2-peer-sent",
      "s2-sheet",
      "s2-tap-add",
      "s2-added",
      "s3-msg-1",
      "s3-msg-2",
      "s3-tap-send",
      "s3-both-sent"
    ];

    const SCENE_DURATIONS = [5400, 4800, 6800, 5600];
    let currentScene = 0;
    let isPaused = false;

    function syncTabs(idx) {
      sceneTabs.forEach((tab) => {
        const match = Number(tab.dataset.scene) === idx;
        tab.classList.toggle("is-active", match);
        tab.setAttribute("aria-selected", String(match));
        if (match) {
          tab.style.setProperty("--scene-ms", `${SCENE_DURATIONS[idx]}ms`);
          // Restart CSS keyframe progress bar cleanly via class reflow
          tab.classList.remove("is-active");
          void tab.offsetWidth;
          tab.classList.add("is-active");
        }
      });
    }

    function resetHeroDom() {
      heroBag.clear();
      heroStage.classList.remove(...ALL_HERO_CLASSES);

      if (elTypedName) elTypedName.textContent = "";
      if (elDobVal) {
        elDobVal.textContent = "Select birthday";
        elDobVal.classList.add("su-placeholder");
      }
      if (elSearchTitle) elSearchTitle.textContent = "Tap Penguin to meet someone";
      if (elSearchSub) elSearchSub.textContent = "Equal footing · no profiles judged upfront";
      if (elAnonCounter) elAnonCounter.textContent = "13 / 15";
      if (elAnonInput) {
        elAnonInput.textContent = "Message…";
        elAnonInput.classList.add("ch-input-placeholder");
      }
      if (elSheetTitle) elSheetTitle.textContent = "15 Messages Reached!";
      if (elFriendStatus) elFriendStatus.textContent = "online";
      if (elFriendInput) {
        elFriendInput.textContent = "Message Nadia…";
        elFriendInput.classList.add("ch-input-placeholder");
      }
    }

    function playHeroScene(idx) {
      currentScene = idx % 4;
      resetHeroDom();
      syncTabs(currentScene);

      if (prefersReducedMotion) {
        heroStage.classList.add(`is-scene-${currentScene}`);
        if (currentScene === 0) {
          if (elTypedName) elTypedName.textContent = "Maya";
          if (elDobVal) {
            elDobVal.textContent = "May 14, 2004";
            elDobVal.classList.remove("su-placeholder");
          }
          heroStage.classList.add(
            "s0-step-1",
            "s0-step-2",
            "s0-step-3",
            "s0-age",
            "s0-photo-1",
            "s0-photo-2",
            "s0-photo-3",
            "s0-ready"
          );
        } else if (currentScene === 1) {
          heroStage.classList.add("s1-matched");
        } else if (currentScene === 2) {
          heroStage.classList.add("s2-sent-1", "s2-peer-sent", "s2-sheet", "s2-added");
        } else {
          heroStage.classList.add("s3-msg-1", "s3-msg-2", "s3-both-sent");
        }
        return;
      }

      if (currentScene === 0) {
        /* ACT 1: Quick Real-Face Sign Up */
        heroStage.classList.add("is-scene-0", "s0-step-1");
        const tAfterName = heroBag.typeText(280, 95, "Maya", (val) => {
          if (elTypedName) elTypedName.textContent = val;
        });

        heroBag.at(tAfterName + 260, () => {
          heroStage.classList.add("s0-step-2", "s0-tap-dob");
          if (elDobVal) {
            elDobVal.textContent = "May 14, 2004";
            elDobVal.classList.remove("su-placeholder");
          }
        });

        heroBag.at(tAfterName + 560, () => {
          heroStage.classList.add("s0-age");
        });

        heroBag.at(tAfterName + 1050, () => {
          heroStage.classList.add("s0-step-3", "s0-photo-1");
        });
        heroBag.at(tAfterName + 1350, () => {
          heroStage.classList.add("s0-photo-2");
        });
        heroBag.at(tAfterName + 1650, () => {
          heroStage.classList.add("s0-photo-3", "s0-step-4", "s0-ready");
        });
        heroBag.at(tAfterName + 2600, () => {
          heroStage.classList.add("s0-tap-next");
        });
      } else if (currentScene === 1) {
        /* ACT 2: One-Tap Penguin Radar Search */
        heroStage.classList.add("is-scene-1");

        heroBag.at(550, () => {
          heroStage.classList.add("s1-tap");
        });

        heroBag.at(920, () => {
          heroStage.classList.remove("s1-tap");
          heroStage.classList.add("s1-searching");
          if (elSearchTitle) elSearchTitle.textContent = "Finding someone online…";
          if (elSearchSub) elSearchSub.textContent = "Matching you for a live anonymous chat";
        });

        heroBag.at(2650, () => {
          heroStage.classList.add("s1-matched");
          if (elSearchTitle) elSearchTitle.textContent = "Matched with Aidan!";
          if (elSearchSub) elSearchSub.textContent = "Reversed alias active · jumping in";
        });
      } else if (currentScene === 2) {
        /* ACT 3: Self-Typing Anonymous Banter -> 15-Msg Mutual Add Friend */
        heroStage.classList.add("is-scene-2");

        heroBag.at(320, () => {
          if (elAnonInput) {
            elAnonInput.textContent = "";
            elAnonInput.classList.remove("ch-input-placeholder");
          }
        });

        const tTyped = heroBag.typeText(
          380,
          36,
          "100% night owl, best talks happen after 11",
          (val) => {
            if (elAnonInput) elAnonInput.textContent = val;
          }
        );

        heroBag.at(tTyped + 180, () => {
          heroStage.classList.add("s2-tap-send");
        });

        heroBag.at(tTyped + 420, () => {
          heroStage.classList.add("s2-sent-1");
          if (elAnonCounter) elAnonCounter.textContent = "14 / 15";
          if (elAnonInput) {
            elAnonInput.textContent = "Message…";
            elAnonInput.classList.add("ch-input-placeholder");
          }
        });

        heroBag.at(tTyped + 820, () => {
          heroStage.classList.add("s2-peer-typing");
        });

        heroBag.at(tTyped + 1750, () => {
          heroStage.classList.remove("s2-peer-typing");
          heroStage.classList.add("s2-peer-sent");
          if (elAnonCounter) elAnonCounter.textContent = "15 / 15";
        });

        heroBag.at(tTyped + 2350, () => {
          heroStage.classList.add("s2-sheet");
        });

        heroBag.at(tTyped + 3350, () => {
          heroStage.classList.add("s2-tap-add");
        });

        heroBag.at(tTyped + 3680, () => {
          heroStage.classList.add("s2-added");
          if (elSheetTitle) elSheetTitle.textContent = "Both Tapped Add Friend!";
        });
      } else if (currentScene === 3) {
        /* ACT 4: Unlocked Real Friends Chat */
        heroStage.classList.add("is-scene-3");

        heroBag.at(450, () => {
          heroStage.classList.add("s3-msg-1");
        });

        heroBag.at(1150, () => {
          heroStage.classList.add("s3-msg-2");
        });

        heroBag.at(1750, () => {
          if (elFriendInput) {
            elFriendInput.textContent = "";
            elFriendInput.classList.remove("ch-input-placeholder");
          }
        });

        const tFriendTyped = heroBag.typeText(
          1820,
          40,
          "same!! drop that late-night playlist",
          (val) => {
            if (elFriendInput) elFriendInput.textContent = val;
          }
        );

        heroBag.at(tFriendTyped + 200, () => {
          heroStage.classList.add("s3-tap-send");
        });

        heroBag.at(tFriendTyped + 450, () => {
          heroStage.classList.add("s3-both-sent");
          if (elFriendInput) {
            elFriendInput.textContent = "Message Nadia…";
            elFriendInput.classList.add("ch-input-placeholder");
          }
        });
      }

      if (!isPaused) {
        heroBag.at(SCENE_DURATIONS[currentScene], () => {
          playHeroScene((currentScene + 1) % 4);
        });
      }
    }

    sceneTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const targetIdx = Number(tab.dataset.scene || "0");
        playHeroScene(targetIdx);
      });
    });

    if (playToggleBtn) {
      playToggleBtn.addEventListener("click", () => {
        isPaused = !isPaused;
        controlsWrap?.classList.toggle("is-paused", isPaused);
        playToggleBtn.setAttribute(
          "aria-label",
          isPaused ? "Resume phone walkthrough" : "Pause phone walkthrough"
        );
        playToggleBtn.innerHTML = isPaused
          ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
          : '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
        if (isPaused) {
          heroBag.clear();
        } else {
          playHeroScene(currentScene);
        }
      });
    }

    playHeroScene(0);
  }

  /* ------------------------------------------------------------------------
     6. HOW IT WORKS PAGE — 4 INDEPENDENT FEATURE DEMO CONTROLLERS
     ------------------------------------------------------------------------ */

  /* Demo 1: Sign Up + 3-Photo Face Detector (#demoSignup) */
  const demoSignup = document.getElementById("demoSignup");
  if (demoSignup) {
    const bag = createTimerBag();
    const nameEl = document.getElementById("demoSuName");
    const countEl = document.getElementById("demoSuPhotoCount");
    const CLS = [
      "s0-step-1",
      "s0-step-2",
      "s0-step-3",
      "s0-step-4",
      "s0-age",
      "s0-warn",
      "s0-photo-1",
      "s0-photo-2",
      "s0-photo-3",
      "s0-ready",
      "s0-tap-next"
    ];

    function runSignupDemo() {
      bag.clear();
      demoSignup.classList.remove(...CLS);
      if (nameEl) nameEl.textContent = "";
      if (countEl) countEl.textContent = "0 / 3 verified";

      if (prefersReducedMotion) {
        if (nameEl) nameEl.textContent = "Liam";
        if (countEl) countEl.textContent = "3 / 3 verified";
        demoSignup.classList.add(
          "s0-step-1",
          "s0-step-2",
          "s0-step-3",
          "s0-step-4",
          "s0-age",
          "s0-photo-1",
          "s0-photo-2",
          "s0-photo-3",
          "s0-ready"
        );
        return;
      }

      demoSignup.classList.add("s0-step-1");
      const t1 = bag.typeText(250, 95, "Liam", (v) => {
        if (nameEl) nameEl.textContent = v;
      });
      bag.at(t1 + 250, () => demoSignup.classList.add("s0-step-2", "s0-age"));
      bag.at(t1 + 800, () => {
        demoSignup.classList.add("s0-step-3", "s0-photo-1");
        if (countEl) countEl.textContent = "1 / 3 verified";
      });
      // Show face-detector prompt briefly when non-face photo is tried
      bag.at(t1 + 1350, () => demoSignup.classList.add("s0-warn"));
      bag.at(t1 + 2450, () => {
        demoSignup.classList.remove("s0-warn");
        demoSignup.classList.add("s0-photo-2");
        if (countEl) countEl.textContent = "2 / 3 verified";
      });
      bag.at(t1 + 2950, () => {
        demoSignup.classList.add("s0-photo-3", "s0-step-4", "s0-ready");
        if (countEl) countEl.textContent = "3 / 3 verified";
      });
      bag.at(t1 + 3800, () => demoSignup.classList.add("s0-tap-next"));
      bag.at(t1 + 5600, runSignupDemo);
    }

    document
      .querySelector('[data-replay="demoSignup"]')
      ?.addEventListener("click", runSignupDemo);
    runSignupDemo();
  }

  /* Demo 2: Search Mode Toggle + Center Penguin Radar (#demoSearch) */
  const demoSearch = document.getElementById("demoSearch");
  if (demoSearch) {
    const bag = createTimerBag();
    const optChat = document.getElementById("demoOptChat");
    const optVoice = document.getElementById("demoOptVoice");
    const quotaEl = document.getElementById("demoSearchQuota");
    const titleEl = document.getElementById("demoSearchTitle");
    const CLS = ["s1-tap-voice", "s1-tap", "s1-searching", "s1-matched"];

    function runSearchDemo() {
      bag.clear();
      demoSearch.classList.remove(...CLS);
      optChat?.classList.add("is-selected");
      optVoice?.classList.remove("is-selected");
      if (quotaEl) quotaEl.textContent = "10 / 10 chats left today";
      if (titleEl) titleEl.textContent = "Tap Penguin to start";

      if (prefersReducedMotion) {
        demoSearch.classList.add("s1-matched");
        return;
      }

      bag.at(900, () => demoSearch.classList.add("s1-tap-voice"));
      bag.at(1200, () => {
        optChat?.classList.remove("is-selected");
        optVoice?.classList.add("is-selected");
        if (quotaEl) quotaEl.textContent = "04:00 voice left today";
      });
      bag.at(2000, () => demoSearch.classList.add("s1-tap"));
      bag.at(2350, () => {
        demoSearch.classList.remove("s1-tap");
        demoSearch.classList.add("s1-searching");
        if (titleEl) titleEl.textContent = "Connecting live voice…";
      });
      bag.at(4100, () => {
        demoSearch.classList.add("s1-matched");
        if (titleEl) titleEl.textContent = "Connected with Ednad!";
      });
      bag.at(6400, runSearchDemo);
    }

    document
      .querySelector('[data-replay="demoSearch"]')
      ?.addEventListener("click", runSearchDemo);
    runSearchDemo();
  }

  /* Demo 3: Live Reversed-Alias Voice Call (#demoVoiceCall) */
  const demoVoiceCall = document.getElementById("demoVoiceCall");
  if (demoVoiceCall) {
    const bag = createTimerBag();
    const timerEl = document.getElementById("demoCallTimer");

    function runVoiceDemo() {
      bag.clear();
      demoVoiceCall.classList.remove("vc-milestone");
      if (timerEl) timerEl.textContent = "01:57";

      if (prefersReducedMotion) {
        if (timerEl) timerEl.textContent = "02:00";
        demoVoiceCall.classList.add("vc-milestone");
        return;
      }

      bag.at(1000, () => {
        if (timerEl) timerEl.textContent = "01:58";
      });
      bag.at(2000, () => {
        if (timerEl) timerEl.textContent = "01:59";
      });
      bag.at(3000, () => {
        if (timerEl) timerEl.textContent = "02:00";
        demoVoiceCall.classList.add("vc-milestone");
      });
      bag.at(6200, runVoiceDemo);
    }

    document
      .querySelector('[data-replay="demoVoiceCall"]')
      ?.addEventListener("click", runVoiceDemo);
    runVoiceDemo();
  }

  /* Demo 4: Friends Chat Craft — Swipe-Right Reply Glow & Emoji Curtain (#demoChatCraft) */
  const demoChatCraft = document.getElementById("demoChatCraft");
  if (demoChatCraft) {
    const bag = createTimerBag();
    const emojiIconSpan = document.getElementById("demoEmojiIcon");
    const CLS = [
      "cc-swiping",
      "cc-reply-bar",
      "s3-both-sent",
      "cc-tap-reply",
      "cc-glow",
      "cc-tap-emoji",
      "cc-emoji-open"
    ];

    const SMILEY_SVG =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/></svg>';
    const KEYBOARD_SVG =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M10.5 10h.01M13.5 10h.01M17 10h.01M8 14h8"/></svg>';

    function runChatCraftDemo() {
      bag.clear();
      demoChatCraft.classList.remove(...CLS);
      if (emojiIconSpan) emojiIconSpan.innerHTML = SMILEY_SVG;

      if (prefersReducedMotion) {
        demoChatCraft.classList.add("s3-both-sent", "cc-glow");
        return;
      }

      // 1. Swipe right on message to quote-reply
      bag.at(700, () => demoChatCraft.classList.add("cc-swiping"));
      bag.at(1200, () => {
        demoChatCraft.classList.remove("cc-swiping");
        demoChatCraft.classList.add("cc-reply-bar");
      });

      // 2. Send reply bubble
      bag.at(2100, () => {
        demoChatCraft.classList.remove("cc-reply-bar");
        demoChatCraft.classList.add("s3-both-sent");
      });

      // 3. Tap quoted reply -> scrolls/highlights original bubble with line glow
      bag.at(3000, () => demoChatCraft.classList.add("cc-tap-reply"));
      bag.at(3300, () => demoChatCraft.classList.add("cc-glow"));
      bag.at(4300, () => demoChatCraft.classList.remove("cc-glow"));

      // 4. Tap emoji icon -> swaps to keyboard icon in 0ms & reveals emoji curtain
      bag.at(4600, () => demoChatCraft.classList.add("cc-tap-emoji"));
      bag.at(4880, () => {
        demoChatCraft.classList.add("cc-emoji-open");
        if (emojiIconSpan) emojiIconSpan.innerHTML = KEYBOARD_SVG;
      });

      bag.at(7400, runChatCraftDemo);
    }

    document
      .querySelector('[data-replay="demoChatCraft"]')
      ?.addEventListener("click", runChatCraftDemo);
    runChatCraftDemo();
  }

  /* ------------------------------------------------------------------------
     7. Smooth FAQ Accordion
     ------------------------------------------------------------------------ */
  const faqItems = Array.from(document.querySelectorAll(".faq-item"));
  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-question");
    if (!trigger) return;

    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove("is-open");
          other.querySelector(".faq-question")?.setAttribute("aria-expanded", "false");
        }
      });
      item.classList.toggle("is-open", !isOpen);
      trigger.setAttribute("aria-expanded", String(!isOpen));
    });
  });

  /* ------------------------------------------------------------------------
     8. Accessible Modals (QR Code & Privacy Summary)
     ------------------------------------------------------------------------ */
  let activeModal = null;
  let lastFocusedTrigger = null;

  function openModal(modalEl, triggerEl = null) {
    if (!modalEl) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    activeModal = modalEl;
    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      modalEl.classList.add("is-visible");
      modalEl.querySelector("[data-close-modal]")?.focus();
    });
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove("is-visible");
    document.body.style.overflow = "";
    activeModal = null;
    window.setTimeout(() => {
      if (!modalEl.classList.contains("is-visible")) {
        modalEl.hidden = true;
      }
    }, 250);
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
      lastFocusedTrigger.focus();
    }
  }

  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(overlay);
    });
    overlay.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(overlay));
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeModal) {
        closeModal(activeModal);
      } else if (mobileDrawer && !mobileDrawer.hidden) {
        closeMobileDrawer();
      }
    }
  });

  const qrModal = document.getElementById("qrModal");
  const qrCodeImg = document.getElementById("qrCodeImg");
  const qrFallback = document.getElementById("qrFallback");
  const qrUrlText = document.getElementById("qrUrlText");
  const copyQrUrlBtn = document.getElementById("copyQrUrlBtn");

  function getDownloadShareUrl() {
    return resolvedApkUrl || DIRECT_APK_GATEWAY;
  }

  function handleOpenQr(triggerEl) {
    if (!qrModal) return;
    const targetUrl = getDownloadShareUrl();
    if (qrUrlText) qrUrlText.textContent = targetUrl;

    if (qrCodeImg) {
      if (qrFallback) qrFallback.hidden = true;
      qrCodeImg.hidden = false;
      qrCodeImg.onload = () => {
        qrCodeImg.hidden = false;
        if (qrFallback) qrFallback.hidden = true;
      };
      qrCodeImg.onerror = () => {
        qrCodeImg.hidden = true;
        if (qrFallback) qrFallback.hidden = false;
      };
      qrCodeImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&color=07070C&bgcolor=FFFFFF&data=${encodeURIComponent(targetUrl)}`;
    }
    openModal(qrModal, triggerEl);
  }

  document.querySelectorAll("#openQrBtn, #passQrTrigger, .js-open-qr").forEach((btn) => {
    btn.addEventListener("click", (e) => handleOpenQr(e.currentTarget));
  });

  copyQrUrlBtn?.addEventListener("click", async () => {
    const url = getDownloadShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      copyQrUrlBtn.textContent = "Copied";
      showToast("Download link copied.");
      window.setTimeout(() => {
        copyQrUrlBtn.textContent = "Copy";
      }, 1800);
    } catch (_) {
      showToast("Copy the link shown in the box.");
    }
  });

  const privacyModal = document.getElementById("privacyModal");
  document.querySelectorAll("#openPrivacyBtn, .js-open-privacy").forEach((btn) => {
    btn.addEventListener("click", (e) => openModal(privacyModal, e.currentTarget));
  });

  /* ------------------------------------------------------------------------
     9. Direct Instant APK Release Gateway Auto-Sync
     ------------------------------------------------------------------------ */
  const apkLinks = Array.from(document.querySelectorAll(".js-apk-download"));
  const releaseNotice = document.getElementById("releaseNotice");

  apkLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (resolvedApkUrl) {
        showToast(`Downloading ${resolvedApkName}…`, 3200);
      } else if (!releaseCheckComplete) {
        showToast("Checking latest Android build…", 2200);
      }
    });
  });

  function formatBytesToMb(bytes) {
    if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
      return "Direct APK";
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatReleaseTime(isoStr) {
    if (!isoStr) return "2026 Alpha";
    const parsed = new Date(isoStr);
    if (Number.isNaN(parsed.getTime())) return "2026 Alpha";
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function applyResolvedRelease(release, asset) {
    resolvedApkUrl = DIRECT_APK_GATEWAY;
    resolvedApkName = asset.name || "penguin-alpha.apk";

    const tag = release.tag_name || "v1.0.6-alpha";
    const sizeText = formatBytesToMb(asset.size);
    const publishedText = formatReleaseTime(release.published_at || asset.updated_at);
    const isAlpha = Boolean(release.prerelease) || /alpha|beta|rc/i.test(tag);

    document.querySelectorAll("#heroReleaseVersion, .js-rel-version").forEach((el) => {
      el.textContent = tag;
    });
    document.querySelectorAll("#heroReleaseSize, .js-rel-size").forEach((el) => {
      el.textContent = sizeText;
    });
    const relVerEl = document.getElementById("releaseVersion");
    const relSizeEl = document.getElementById("releaseSize");
    const relDateEl = document.getElementById("releaseDate");
    const passVerEl = document.getElementById("passVersion");
    const passChannelEl = document.getElementById("passChannel");
    const primaryLabelEl = document.getElementById("primaryDownloadLabel");

    if (relVerEl) relVerEl.textContent = tag;
    if (relSizeEl) relSizeEl.textContent = sizeText;
    if (relDateEl) relDateEl.textContent = publishedText;
    if (passVerEl) passVerEl.textContent = tag;
    if (passChannelEl) passChannelEl.textContent = isAlpha ? "PUBLIC ALPHA" : "STABLE APK";
    if (primaryLabelEl) {
      primaryLabelEl.textContent = isAlpha
        ? `Download Alpha (${tag})`
        : `Download APK (${tag})`;
    }

    if (releaseNotice) releaseNotice.hidden = true;

    apkLinks.forEach((link) => {
      link.href = resolvedApkUrl;
      link.dataset.apkReady = "true";
    });
  }

  async function resolveLatestApkRelease() {
    try {
      const gwRes = await fetch(`${DIRECT_APK_GATEWAY}?meta=1`, {
        headers: { Accept: "application/json" }
      });
      if (gwRes.ok) {
        const meta = await gwRes.json();
        if (meta && meta.tag_name) {
          applyResolvedRelease(
            {
              tag_name: meta.tag_name,
              published_at: meta.published_at,
              prerelease: meta.prerelease
            },
            {
              name: meta.name || "penguin-alpha.apk",
              size: Number(meta.size || 0),
              browser_download_url: DIRECT_APK_GATEWAY
            }
          );
          releaseCheckComplete = true;
          return;
        }
      }
    } catch (_) {}

    const candidateRepos = ["penguin-app/penguin", "penguin-app/penguin-app.github.io"];
    try {
      for (const repo of candidateRepos) {
        let res;
        try {
          res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=5`, {
            headers: { Accept: "application/vnd.github+json" }
          });
        } catch (_) {
          continue;
        }
        if (!res || !res.ok) continue;
        const releases = await res.json();
        if (!Array.isArray(releases)) continue;

        for (const rel of releases) {
          if (!rel || rel.draft) continue;
          const assets = Array.isArray(rel.assets) ? rel.assets : [];
          const apkAsset = assets.find(
            (a) => a && typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk")
          );
          if (apkAsset) {
            applyResolvedRelease(rel, apkAsset);
            releaseCheckComplete = true;
            return;
          }
        }
      }
    } finally {
      releaseCheckComplete = true;
    }
  }

  resolveLatestApkRelease();
})();
