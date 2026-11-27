/* SHIO ARCHIVE — Minimal Premium */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  const CONTENT = window.SHIO_CONTENT || { characters: [] };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PANELS = ["profile", "story", "gallery", "music"];

  /* ---------- 共用元素 ---------- */
  const landing = $("#landing");
  const site = $("#site");
  const audio = $("#background-music");

  const charactersPage = $("#characters");
  const characterWorld = $("#character-world");
  const transition = $("#character-transition");
  const transitionBackground = $("#transition-background");
  const transitionName = $("#transition-name");
  const transitionEnglish = $("#transition-english");

  /* =========================================================
     Landing
     ========================================================= */
  let entering = false;
  let entered = false;

  async function fadeInLandingMusic() {
    if (!audio) return;
    audio.volume = 0;

    try {
      await audio.play();
      const targetVolume = 0.55;
      const timer = window.setInterval(() => {
        audio.volume = Math.min(targetVolume, audio.volume + 0.025);
        if (audio.volume >= targetVolume) window.clearInterval(timer);
      }, 80);
    } catch (error) {
      console.info("尚未放入 assets/audio/theme.mp3，或瀏覽器阻擋自動播放。", error);
    }
  }

  function enterSite() {
    if (entering) return;
    entering = true;

    landing.classList.add("is-entering");
    fadeInLandingMusic();

    window.setTimeout(() => {
      site.classList.add("is-visible");
      site.setAttribute("aria-hidden", "false");
    }, 850);

    window.setTimeout(() => landing.classList.add("is-leaving"), 1450);

    window.setTimeout(() => {
      landing.style.display = "none";
      entered = true;
      window.scrollTo({ top: 0, behavior: "auto" });
      onIdle(preloadAllCharacterAssets);
    }, 2350);
  }

  $("#enter-site").addEventListener("click", enterSite);
  landing.addEventListener("click", (event) => {
    if (!event.target.closest("#enter-site")) enterSite();
  });
  document.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && !entering) {
      event.preventDefault();
      enterSite();
    }
  });

  function onIdle(callback) {
    if ("requestIdleCallback" in window) window.requestIdleCallback(callback, { timeout: 2500 });
    else window.setTimeout(callback, 600);
  }

  /* =========================================================
     手機選單（含焦點管理）
     ========================================================= */
  const mobileMenu = $("#mobile-menu");
  const mobileMenuOpen = $("#mobile-menu-open");
  const mobileMenuClose = $("#mobile-menu-close");
  let menuReturnFocus = null;

  function openMenu() {
    menuReturnFocus = document.activeElement;
    mobileMenu.classList.add("is-open");
    mobileMenu.setAttribute("aria-hidden", "false");
    mobileMenuClose.focus();
  }

  function closeMenu() {
    if (!mobileMenu.classList.contains("is-open")) return;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    if (menuReturnFocus && menuReturnFocus.focus) menuReturnFocus.focus();
  }

  mobileMenuOpen.addEventListener("click", openMenu);
  mobileMenuClose.addEventListener("click", closeMenu);
  $$("[data-menu-link]").forEach((link) => link.addEventListener("click", closeMenu));

  mobileMenu.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = $$("button, a[href]", mobileMenu);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* =========================================================
     角色輪播（三卡、無限循環）
     ========================================================= */
  const track = $(".character-track");
  const viewport = $(".character-viewport");
  const cards = $$(".character-card");
  const previousButton = $(".character-arrow--prev");
  const nextButton = $(".character-arrow--next");
  const jumpButtons = $$("[data-character-jump]");
  const liveRegion = $("#character-live");

  const STEP_MS = 610;
  let activeCardIndex = 0;
  let carouselBusy = false;
  let navigationToken = 0;
  let sliderInitialized = false;
  let switchTimer = 0;

  function updateQuickNav() {
    jumpButtons.forEach((button) => {
      const target = Number(button.dataset.characterJump);
      const exists = target < cards.length;
      const active = exists && target === activeCardIndex;

      button.disabled = !exists;
      button.classList.toggle("is-unavailable", !exists);
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  function updateCharacterSlider() {
    if (!cards.length) return;
    track.style.transform = "none";

    if (sliderInitialized) {
      track.classList.add("is-switching");
      window.clearTimeout(switchTimer);
      switchTimer = window.setTimeout(() => track.classList.remove("is-switching"), 720);
    }

    cards.forEach((card, index) => {
      let distance = (index - activeCardIndex + cards.length) % cards.length;
      if (distance > cards.length / 2) distance -= cards.length;

      const current = distance === 0;
      const previous = distance === -1;
      const next = distance === 1;
      const visible = current || previous || next;

      card.classList.toggle("is-current", current);
      card.classList.toggle("is-previous", previous);
      card.classList.toggle("is-next", next);
      card.classList.toggle("is-off-left", distance < -1);
      card.classList.toggle("is-off-right", distance > 1);
      card.classList.remove("is-hidden");

      card.setAttribute("aria-hidden", String(!visible));
      card.tabIndex = visible ? 0 : -1;
      if (current) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
    });

    if (liveRegion && sliderInitialized) {
      const card = cards[activeCardIndex];
      liveRegion.textContent = `${card.dataset.name} ${card.dataset.english}`;
    }

    sliderInitialized = true;
    updateQuickNav();
  }

  function moveToCharacter(index) {
    if (!cards.length) return;
    activeCardIndex = ((index % cards.length) + cards.length) % cards.length;
    updateCharacterSlider();
  }

  function setCarouselBusy(busy) {
    carouselBusy = busy;
    track.classList.toggle("is-dot-navigating", busy);
    [previousButton, nextButton].forEach((button) =>
      button.setAttribute("aria-disabled", String(busy))
    );
  }

  /** 沿最短方向逐張滑動到目標角色 */
  async function animateToCharacter(target) {
    if (!Number.isInteger(target) || target < 0 || target >= cards.length) return;
    if (target === activeCardIndex) return;

    const token = ++navigationToken;
    const forward = (target - activeCardIndex + cards.length) % cards.length;
    const backward = (activeCardIndex - target + cards.length) % cards.length;
    const direction = forward <= backward ? 1 : -1;
    const steps = Math.min(forward, backward);

    setCarouselBusy(true);
    try {
      for (let step = 0; step < steps; step += 1) {
        if (token !== navigationToken) return;
        moveToCharacter(activeCardIndex + direction);
        await wait(reduceMotion ? 0 : STEP_MS);
      }
    } finally {
      if (token === navigationToken) setCarouselBusy(false);
    }
  }

  function step(direction) {
    if (carouselBusy) return;
    moveToCharacter(activeCardIndex + direction);
  }

  previousButton.addEventListener("click", () => step(-1));
  nextButton.addEventListener("click", () => step(1));

  jumpButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (!carouselBusy) animateToCharacter(Number(button.dataset.characterJump));
    });
  });

  /* 滑鼠滾輪：在角色卡上滾動即切換角色（橫向或縱向皆可） */
  let wheelLocked = false;
  viewport.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey) return;

      event.preventDefault();
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (wheelLocked || carouselBusy || Math.abs(delta) < 4) return;

      wheelLocked = true;
      step(delta > 0 ? 1 : -1);
      window.setTimeout(() => (wheelLocked = false), 680);
    },
    { passive: false }
  );

  /* 觸控：水平位移需明顯大於垂直位移，避免直向捲動誤觸 */
  let touchStartX = 0;
  let touchStartY = 0;
  viewport.addEventListener(
    "touchstart",
    (event) => {
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    },
    { passive: true }
  );
  viewport.addEventListener(
    "touchend",
    (event) => {
      if (carouselBusy) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      step(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );

  /* 鍵盤 ← → */
  document.addEventListener("keydown", (event) => {
    if (!entered || !charactersPage.classList.contains("page--active")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.target.closest("input, textarea, [role='dialog'].is-open")) return;
    if (lightbox.classList.contains("is-open") || mobileMenu.classList.contains("is-open")) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  });

  window.addEventListener("resize", updateCharacterSlider);

  /* =========================================================
     圖片預載（進站後於閒置時執行）
     ========================================================= */
  const assetCache = new Map();

  function preloadAsset(src) {
    if (assetCache.has(src)) return assetCache.get(src);

    const promise = new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = async () => {
        try {
          await image.decode?.();
        } catch {
          /* 部分瀏覽器不支援 decode */
        }
        resolve(src);
      };
      image.onerror = () => resolve(src);
      image.src = src;
    });

    assetCache.set(src, promise);
    return promise;
  }

  const assetNumber = (index) => String(index + 1).padStart(2, "0");
  const worldImage = (index) => `assets/images/world/world-${assetNumber(index)}.webp`;
  const profileImageOf = (index) =>
    characterContent(index).profile?.image ||
    `assets/images/profile/profile-${assetNumber(index)}.webp`;

  function preloadAllCharacterAssets() {
    cards.forEach((_, index) => {
      preloadAsset(worldImage(index));
      preloadAsset(profileImageOf(index));
    });
  }

  /* =========================================================
     角色內容（資料來源：data/content.js）
     ========================================================= */
  function characterContent(index) {
    return CONTENT.characters?.[index] || {};
  }

  const worldName = $("#world-name");
  const worldEnglish = $("#world-english");
  const worldScene = $("#world-scene");
  const worldCharacterLabel = $("#world-character-label");

  function setText(selector, value) {
    const element = $(selector);
    if (element && typeof value === "string") element.textContent = value;
  }

  function replaceThemeClass(element, prefix, theme) {
    [...element.classList]
      .filter((name) => name.startsWith(prefix))
      .forEach((name) => element.classList.remove(name));
    element.classList.add(`${prefix}${theme}`);
  }

  function renderProfile(index, data) {
    const profile = data.profile || {};
    const card = cards[index];

    setText("#profile-name", card.dataset.name);
    if (profile.intro) setText("#profile-intro", profile.intro);

    const image = $("#profile-image");
    image.src = profileImageOf(index);
    image.alt = `${card.dataset.name}角色設定圖`;

    const details = $("#profile-details");
    details.replaceChildren();
    [
      ["生日", profile.birthday],
      ["性格", profile.personality],
      ["設計", profile.design]
    ].forEach(([label, value]) => {
      if (!value) return;
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = value;
      details.append(dt, dd);
    });
  }

  function renderGallery(data) {
    const gallery = data.gallery || {};
    setText("#gallery-heading", gallery.heading);
    setText("#gallery-description", gallery.description);

    galleryItems.forEach((button, i) => {
      const item = gallery.items?.[i];
      if (!item) return;
      button.dataset.title = item.title || `作品 ${String(i + 1).padStart(2, "0")}`;
      button.dataset.caption = item.caption || "";
      if (item.image) button.dataset.image = item.image;
      button.setAttribute("aria-label", `開啟${button.dataset.title}`);
    });
  }

  function renderMusic(data) {
    const music = data.music || {};
    setText("#music-heading", music.heading);
    setText("#music-description", music.description);
    setText("#record-label", music.recordLabel);
    setText("#track-title", music.trackTitle);
    setText("#track-subtitle", music.trackSubtitle);
  }

  /* =========================================================
     故事書
     ========================================================= */
  const storySpread = $("#story-spread");
  const storyLeft = $("#story-left");
  const storyRight = $("#story-right");
  const storySelectedTitle = $("#story-selected-title");
  const storySelectedHint = $("#story-selected-hint");
  const storySelectedImage = $("#story-selected-image");

  let storyCharacter = 0;
  let storyIndex = 0;
  let selectedChapter = null;
  let storyTimers = [];

  function storyPages() {
    const chapters = characterContent(storyCharacter).story?.chapters || [];
    const pages = [];
    for (let i = 0; i < chapters.length; i += 2) pages.push(chapters.slice(i, i + 2));
    return pages.length ? pages : [[]];
  }

  function selectChapter(chapter, button) {
    const story = characterContent(storyCharacter).story || {};

    if (selectedChapter === chapter) {
      if (chapter.url) {
        window.open(chapter.url, "_blank", "noopener,noreferrer");
      } else {
        storySelectedHint.textContent = story.unsetHint || "此章節的連結尚未設定。";
      }
      return;
    }

    selectedChapter = chapter;
    $$(".story-book__chapter").forEach((item) => {
      item.classList.remove("is-selected");
      item.setAttribute("aria-pressed", "false");
    });
    button.classList.add("is-selected");
    button.setAttribute("aria-pressed", "true");

    storySelectedTitle.textContent = chapter.title;
    storySelectedHint.textContent =
      story.selectedHint || "已選取此章節，再點擊一次確認進入。";
    storySelectedImage.classList.add("is-changing");
    storySelectedImage.src = chapter.image;
    storySelectedImage.alt = `${chapter.title}章節示意圖`;
    storySelectedImage.addEventListener(
      "load",
      () => storySelectedImage.classList.remove("is-changing"),
      { once: true }
    );
  }

  function createChapterButton(chapter) {
    if (!chapter) return document.createDocumentFragment();

    const button = document.createElement("button");
    const small = document.createElement("small");
    const title = document.createElement("h4");
    const cta = document.createElement("span");
    const arrow = document.createElement("i");

    button.className = "story-book__chapter";
    button.type = "button";
    button.setAttribute("aria-label", `選取第 ${chapter.number} 章：${chapter.title}`);
    button.setAttribute("aria-pressed", "false");

    small.textContent = `CHAPTER ${chapter.number}`;
    title.textContent = chapter.title;
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    cta.append("點擊選取 ", arrow);
    button.append(small, title, cta);

    button.addEventListener("click", () => selectChapter(chapter, button));
    return button;
  }

  function renderStory() {
    storyTimers.forEach(window.clearTimeout);
    storyTimers = [];

    const story = characterContent(storyCharacter).story || {};
    const [left, right] = storyPages()[storyIndex] || [];

    selectedChapter = null;
    storySelectedTitle.textContent = story.heading || "選擇章節";
    storySelectedHint.textContent =
      story.description || "點擊一次選取章節，再點擊一次確認進入。";
    if (left) {
      storySelectedImage.src = left.image;
      storySelectedImage.alt = `${left.title}章節示意圖`;
    }

    storySpread.classList.add("is-turning");
    storyTimers.push(
      window.setTimeout(() => {
        storyLeft.replaceChildren(createChapterButton(left));
        storyRight.replaceChildren(createChapterButton(right));
      }, reduceMotion ? 0 : 180),
      window.setTimeout(() => storySpread.classList.remove("is-turning"), reduceMotion ? 0 : 420)
    );
  }

  function setStoryCharacter(index) {
    storyCharacter = index;
    storyIndex = 0;
    renderStory();
  }

  function turnStory(direction) {
    const total = storyPages().length;
    storyIndex = (storyIndex + direction + total) % total;
    renderStory();
  }

  $("#story-prev").addEventListener("click", () => turnStory(-1));
  $("#story-next").addEventListener("click", () => turnStory(1));

  /* =========================================================
     圖庫燈箱（含上一張／下一張與焦點還原）
     ========================================================= */
  const lightbox = $("#lightbox");
  const lightboxImage = $("#lightbox-image-element");
  const lightboxCaption = $("#lightbox-caption");
  const lightboxClose = $("#lightbox-close");
  const galleryItems = $$(".gallery-item");
  let lightboxIndex = 0;
  let lightboxReturnFocus = null;

  function showLightbox(index) {
    const count = galleryItems.length;
    lightboxIndex = (index + count) % count;
    const item = galleryItems[lightboxIndex];
    const title = item.dataset.title || "";
    const caption = item.dataset.caption;

    lightboxImage.src = item.dataset.image;
    lightboxImage.alt = title;
    lightboxCaption.textContent = caption ? `${title} — ${caption}` : title;
  }

  function openLightbox(index) {
    lightboxReturnFocus = document.activeElement;
    showLightbox(index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox.classList.contains("is-open")) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (lightboxReturnFocus && lightboxReturnFocus.focus) lightboxReturnFocus.focus();
  }

  galleryItems.forEach((item, index) => item.addEventListener("click", () => openLightbox(index)));
  lightboxClose.addEventListener("click", closeLightbox);
  $("#lightbox-prev").addEventListener("click", () => showLightbox(lightboxIndex - 1));
  $("#lightbox-next").addEventListener("click", () => showLightbox(lightboxIndex + 1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeLightbox();
      closeMenu();
      return;
    }
    if (!lightbox.classList.contains("is-open")) return;
    if (event.key === "ArrowLeft") showLightbox(lightboxIndex - 1);
    if (event.key === "ArrowRight") showLightbox(lightboxIndex + 1);
  });

  /* =========================================================
     頁面路由（hash）：#/  #/c/2  #/c/2/story
     ========================================================= */
  const objectButtons = $$(".object-nav__item");
  const contentPanels = $$(".content-panel");
  let currentWorld = -1;
  let currentPanel = "profile";

  function parseRoute() {
    const match = location.hash.match(/^#\/c\/(\d+)(?:\/([a-z]+))?$/);
    if (!match) return null;

    const index = Number(match[1]) - 1;
    if (index < 0 || index >= cards.length) return null;

    const panel = PANELS.includes(match[2]) ? match[2] : "profile";
    return { index, panel };
  }

  function routeHash(index, panel) {
    return `#/c/${index + 1}${panel && panel !== "profile" ? `/${panel}` : ""}`;
  }

  function setPanel(name, { scroll = false, updateUrl = true } = {}) {
    currentPanel = name;

    objectButtons.forEach((button) => {
      const active = button.dataset.panel === name;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    contentPanels.forEach((panel) => panel.classList.toggle("is-active", panel.dataset.content === name));

    if (updateUrl && currentWorld >= 0) {
      history.replaceState(null, "", routeHash(currentWorld, name));
    }
    if (scroll) {
      $(`[data-content="${name}"]`)?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start"
      });
    }
  }

  objectButtons.forEach((button) => {
    button.addEventListener("click", () => setPanel(button.dataset.panel, { scroll: true }));
  });

  function showWorld(index, panel) {
    const card = cards[index];
    const data = characterContent(index);
    const theme = card.dataset.theme;

    if (currentWorld !== index) {
      currentWorld = index;
      worldName.textContent = card.dataset.name;
      worldEnglish.textContent = card.dataset.english;
      worldCharacterLabel.textContent = `${card.dataset.name}角色主視覺`;
      replaceThemeClass(worldScene, "world-scene--", theme);
      worldScene.style.setProperty("--selected-world-image", `url("${worldImage(index)}")`);

      renderProfile(index, data);
      renderGallery(data);
      renderMusic(data);
      setStoryCharacter(index);
    }

    moveToCharacter(index);
    charactersPage.classList.remove("page--active");
    characterWorld.classList.add("page--active");
    characterWorld.setAttribute("aria-hidden", "false");
    setPanel(panel, { updateUrl: false });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function showList() {
    characterWorld.classList.remove("page--active");
    characterWorld.setAttribute("aria-hidden", "true");
    charactersPage.classList.add("page--active");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function route() {
    const target = parseRoute();
    if (target) showWorld(target.index, target.panel);
    else showList();
    closeCharacterTransition();
  }

  window.addEventListener("hashchange", route);
  $("#back-to-characters").addEventListener("click", () => {
    if (parseRoute()) location.hash = "#/";
    else route();
  });

  /* =========================================================
     角色轉場
     ========================================================= */
  function closeCharacterTransition() {
    transition.classList.remove("is-active");
    transition.setAttribute("aria-hidden", "true");
  }

  function enterCharacter(index) {
    const card = cards[index];
    const world = worldImage(index);

    transitionName.textContent = card.dataset.name;
    transitionEnglish.textContent = card.dataset.english;
    transitionBackground.style.setProperty("--selected-world-image", `url("${world}")`);
    replaceThemeClass(transitionBackground, "character-transition__background--", card.dataset.theme);

    const go = () => {
      const target = routeHash(index, "profile");
      /* 網址相同時 hashchange 不會觸發，需直接處理 */
      if (location.hash === target) route();
      else location.hash = target;
    };

    if (reduceMotion) {
      go();
      return;
    }

    Promise.all([preloadAsset(world), preloadAsset(profileImageOf(index))]).then(() =>
      requestAnimationFrame(() => {
        transition.classList.add("is-active");
        transition.setAttribute("aria-hidden", "false");
      })
    );

    window.setTimeout(go, 680);
    window.setTimeout(closeCharacterTransition, 1600); /* 保險：確保不會停在黑畫面 */
  }

  cards.forEach((card, index) => {
    card.addEventListener("click", () => {
      if (carouselBusy) return;
      if (index !== activeCardIndex) moveToCharacter(index);
      else enterCharacter(index);
    });
  });

  /* =========================================================
     音樂
     ========================================================= */
  const musicToggle = $("#music-toggle");
  const mobileMusicToggle = $("#mobile-music-toggle");
  const recordToggle = $("#record-toggle");
  const musicMute = $("#music-mute");
  const musicProgress = $("#music-progress");
  const musicStatus = $("#music-status");

  function syncMusicUI() {
    const playing = !audio.paused;
    musicToggle.textContent = playing ? "Ⅱ" : "▶";
    musicToggle.setAttribute("aria-label", playing ? "暫停背景音樂" : "播放背景音樂");
    mobileMusicToggle.textContent = playing ? "Ⅱ" : "♪";
    recordToggle.classList.toggle("is-playing", playing);
    musicStatus.textContent = playing ? "播放中" : "已暫停";
  }

  async function toggleMusic() {
    if (audio.paused) {
      try {
        await audio.play();
      } catch (error) {
        musicStatus.textContent = "請放入 assets/audio/theme.mp3";
        console.warn(error);
      }
    } else {
      audio.pause();
    }
    syncMusicUI();
  }

  [musicToggle, mobileMusicToggle, recordToggle].forEach((button) =>
    button.addEventListener("click", toggleMusic)
  );

  musicMute.addEventListener("click", () => {
    audio.muted = !audio.muted;
    musicMute.textContent = audio.muted ? "×" : "♫";
    musicMute.setAttribute("aria-label", audio.muted ? "取消靜音" : "靜音");
  });

  const paintProgress = () =>
    musicProgress.style.setProperty("--progress", `${musicProgress.value}%`);

  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      musicProgress.value = (audio.currentTime / audio.duration) * 100;
      paintProgress();
    }
  });

  musicProgress.addEventListener("input", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = (Number(musicProgress.value) / 100) * audio.duration;
    }
    paintProgress();
  });

  audio.addEventListener("play", syncMusicUI);
  audio.addEventListener("pause", syncMusicUI);
  audio.addEventListener("error", () => {
    musicStatus.textContent = "請放入 assets/audio/theme.mp3";
  });

  /* =========================================================
     初始化
     ========================================================= */
  closeCharacterTransition();
  syncMusicUI();
  moveToCharacter(0);
  route();
})();
