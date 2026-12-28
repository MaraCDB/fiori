const FlowerShopFrame = (() => {
  const STORAGE_KEY = "fiori.frame";
  const FINE_POINTER = "(hover: hover) and (pointer: fine)";
  const KEYS = { up: "ArrowUp", left: "ArrowLeft", right: "ArrowRight", down: "ArrowDown", b: "Escape" };

  /** Picks the frame for a window: "phone", "console" or "none" when the game fills the page. */
  function chooseFrame({ width, height, hasFinePointer, choice }) {
    if (!hasFinePointer || height < 560) return "none";
    const isTallEnoughForPhone = height >= 650;
    if (width >= 1120 && (choice === "console" || !isTallEnoughForPhone)) return "console";
    return width >= 560 && isTallEnoughForPhone ? "phone" : "none";
  }

  /** Tells whether both frames fit, so that the player can switch between them. */
  function canSwitch({ width, height, hasFinePointer }) {
    return hasFinePointer && width >= 1120 && height >= 650;
  }

  const readChoice = () => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "console" ? "console" : "phone";
    } catch {
      return "phone";
    }
  };
  const saveChoice = (choice) => {
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      return;
    }
  };

  /** Plays a console control inside the game: a direction, "a" to confirm, "b" to go back. */
  function pressControl(control, game) {
    const { activeElement, body } = game.ownerDocument;
    const isInGame = game.contains(activeElement);
    game.classList.add("is-using-controls");
    if (control === "a" && isInGame) {
      activeElement.click();
      return;
    }
    const key = KEYS[control] ?? KEYS.right;
    (isInGame ? activeElement : body).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  }

  /** Puts the mounted game in its frame and shows the way back to the Lab. Does nothing inside another page. */
  function start(game) {
    if (window.self !== window.top) return;
    const labLink = document.getElementById("lab");
    const switchButtons = [...document.querySelectorAll("#frame-switch button")];
    const finePointer = window.matchMedia(FINE_POINTER);
    let choice = readChoice();

    const update = () => {
      const view = { width: window.innerWidth, height: window.innerHeight, hasFinePointer: finePointer.matches, choice };
      const frame = chooseFrame(view);
      const labParent = frame !== "none" && view.width >= 760 ? document.body : game.querySelector(".fs-start:not([hidden]) .fs-start-top") ?? game.querySelector(".fs-header-row");
      document.body.dataset.frame = frame;
      document.getElementById("frame-switch").hidden = !canSwitch(view);
      switchButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.choice === frame)));
      if (labLink.parentElement !== labParent) labParent.prepend(labLink);
    };

    switchButtons.forEach((button) => button.addEventListener("click", () => {
      choice = button.dataset.choice;
      saveChoice(choice);
      update();
    }));
    document.querySelectorAll("[data-control]").forEach((button) => {
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("pointerdown", () => pressControl(button.dataset.control, game));
    });
    game.addEventListener("click", update);
    game.addEventListener("pointerdown", () => game.classList.remove("is-using-controls"));
    window.addEventListener("resize", update);
    finePointer.addEventListener("change", update);
    update();
    labLink.hidden = false;
  }

  return { chooseFrame, canSwitch, pressControl, start };
})();
