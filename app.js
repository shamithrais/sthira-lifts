(function () {
  "use strict";

  var root = document.documentElement;
  var loader = document.getElementById("loader");
  var shaft = document.querySelector(".shaft");
  var car = document.getElementById("car");
  var readout = document.getElementById("floor-readout");
  var heading = document.getElementById("hero-title");
  var levelNum = document.getElementById("hero-level-num");
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".floor-btn"));
  var sections = Array.prototype.slice.call(document.querySelectorAll("[data-floor-section]"));
  var form = document.getElementById("inspection-form");
  var status = document.getElementById("form-status");
  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mobileQuery = window.matchMedia("(max-width: 720px)");
  var activeFloor = "4";
  var activated = false;
  var spyLockedUntil = 0;

  function reducedMotion() {
    return motionQuery.matches;
  }

  /* ---------- Loader: wait for the 3D scenes, then part the lift doors ---------- */

  var LOADER_MIN = 550;
  var LOADER_MAX = 6500;
  var loaderStarted = performance.now();
  var revealsDone = false;
  var introStarted = false;
  var sceneNeeds = {
    hero: !!document.getElementById("hero-frame"),
    shaft: !!shaft
  };
  var sceneReady = { hero: false, shaft: false };
  var fontsDone = !(document.fonts && document.fonts.ready);

  function scenesReady() {
    if (!fontsDone) return false;
    return Object.keys(sceneNeeds).every(function (name) {
      return !sceneNeeds[name] || sceneReady[name];
    });
  }

  function tryReveal() {
    if (revealsDone) return;
    if (!scenesReady()) return;
    var elapsed = performance.now() - loaderStarted;
    if (loader && elapsed < LOADER_MIN) {
      window.setTimeout(tryReveal, LOADER_MIN - elapsed);
      return;
    }
    startReveal();
  }

  function startReveal() {
    if (revealsDone) return;
    revealsDone = true;
    window.__sthiraRevealed = true;
    if (loader) loader.classList.add("is-opening");
    root.classList.remove("is-loading");
    root.classList.add("is-revealed");
    startIntro();
    window.dispatchEvent(new CustomEvent("sthira:reveal"));
    window.setTimeout(function () {
      if (loader) loader.classList.add("is-done");
    }, 1250);
  }

  window.addEventListener("sthira:ready", function (event) {
    var scene = event.detail && event.detail.scene;
    if (scene && Object.prototype.hasOwnProperty.call(sceneReady, scene)) {
      sceneReady[scene] = true;
      tryReveal();
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      fontsDone = true;
      tryReveal();
    });
  }

  // Never leave a visitor behind the loader if something fails to load.
  window.setTimeout(startReveal, LOADER_MAX);

  function markPressed(floor) {
    buttons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.floor === floor));
    });
  }

  function markCurrent(floor) {
    sections.forEach(function (section) {
      section.classList.toggle("is-current", section.dataset.floorSection === floor);
    });
  }

  function updateReadout(floor) {
    if (!readout || readout.textContent === floor) return;
    readout.textContent = floor;
    readout.classList.remove("roll");
    if (!reducedMotion()) {
      void readout.offsetWidth;
      readout.classList.add("roll");
    }
  }

  function moveCar() {
    if (!shaft || !car) return;
    if (!mobileQuery.matches) {
      car.style.transform = "";
      return;
    }
    var activeButton = buttons.filter(function (button) {
      return button.dataset.floor === activeFloor;
    })[0];
    if (!activeButton) return;

    var shaftRect = shaft.getBoundingClientRect();
    var buttonRect = activeButton.getBoundingClientRect();
    var x = buttonRect.left - shaftRect.left + buttonRect.width / 2 - car.offsetWidth / 2;
    car.style.transform = "translateX(" + Math.round(x) + "px)";
  }

  function activate(floor) {
    if (floor === activeFloor && activated) return;
    var previous = activated ? activeFloor : null;
    activeFloor = floor;
    activated = true;
    markPressed(floor);
    markCurrent(floor);
    if (previous !== null) updateReadout(floor);
    moveCar();
    window.dispatchEvent(new CustomEvent("sthira:floor", {
      detail: { floor: floor, previous: previous }
    }));
  }

  function splitHeading(element) {
    if (!element || element.dataset.split === "1") return;
    var words = element.textContent.trim().split(/\s+/);
    if (words.length < 2) return;
    element.textContent = "";
    words.forEach(function (word, index) {
      var wrap = document.createElement("span");
      wrap.className = "word";
      var inner = document.createElement("span");
      inner.className = "word-inner";
      inner.style.setProperty("--w", index);
      inner.textContent = word;
      wrap.appendChild(inner);
      element.appendChild(wrap);
      if (index < words.length - 1) {
        element.appendChild(document.createTextNode(" "));
      }
    });
    element.dataset.split = "1";
  }

  if (heading && !reducedMotion()) {
    splitHeading(heading);
  }

  function startIntro() {
    if (introStarted) return;
    introStarted = true;
    if (!levelNum || reducedMotion()) return;
    var levelFrames = ["07", "06", "05", "04"];
    var levelFrame = 0;
    levelNum.textContent = levelFrames[0];
    var tickLevel = function () {
      levelFrame += 1;
      if (levelFrame >= levelFrames.length) return;
      levelNum.textContent = levelFrames[levelFrame];
      levelNum.classList.remove("tick");
      void levelNum.offsetWidth;
      levelNum.classList.add("tick");
      if (levelFrame < levelFrames.length - 1) {
        window.setTimeout(tickLevel, 110);
      }
    };
    window.setTimeout(tickLevel, 140);
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      var target = document.getElementById(button.dataset.target);
      if (!target) return;

      activate(button.dataset.floor);

      spyLockedUntil = performance.now() + (reducedMotion() ? 0 : 750);
      target.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    });
  });

  if ("IntersectionObserver" in window) {
    var visible = {};
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          visible[entry.target.dataset.floorSection] = entry.isIntersecting;
        });
        if (performance.now() < spyLockedUntil) return;
        var current = sections.filter(function (section) {
          return visible[section.dataset.floorSection];
        })[0];
        if (current) activate(current.dataset.floorSection);
      },
      { rootMargin: "-45% 0px -54% 0px", threshold: 0 }
    );
    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  window.addEventListener("resize", moveCar);
  window.addEventListener("load", moveCar);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(moveCar);
  }
  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener("change", moveCar);
  }

  if (form && status) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      status.hidden = false;
      window.setTimeout(function () {
        status.textContent = "Nothing was sent. This is a demo website, so your details were not sent anywhere.";
      }, 0);
    });
  }

  requestAnimationFrame(function () {
    activate(activeFloor);
  });
})();
