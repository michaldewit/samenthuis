// Appended by the loopback test proxy to the browser bundle only in OS jobs.
(async () => {
  const report = async (stage) => {
    await fetch("/__test/" + encodeURIComponent(stage), { method: "POST" });
  };
  const wait = async (predicate, label) => {
    for (let i = 0; i < 270; i++) {
      if (predicate()) return;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    const status = {
      visible: document.visibilityState,
      session: !!document.querySelector(".avatar"),
      task: !!task(),
      pending: body().includes("wachtend"),
      offline: body().includes("Offline"),
    };
    await report("timeout " + JSON.stringify(status));
    throw new Error(label);
  };
  const body = () => document.body.innerText;
  const loginForm = () => document.querySelector('input[autocomplete="username"]')?.form;
  const task = () =>
    [...document.querySelectorAll("article")].find((x) =>
      x.innerText.includes("Vaatwasser uitruimen"),
    );
  let phase = "startup";
  try {
    const marker = "device-probe";
    if (
      location.search.includes("restart") ||
      location.search.includes("fast")
    ) {
      if (localStorage.getItem(marker) !== "ready")
        throw Error(
          "profile, active=" + Boolean(localStorage.getItem("active")),
        );
      await wait(
        () => body().includes("1 wachtend") && body().includes("Offline"),
        "offline restart",
      );
      if (!navigator.serviceWorker.controller)
        throw Error("no controlling worker");
      if (location.search.includes("fast")) {
        await report("fast-recovered");
        return;
      }
      await report("reopened");
      await wait(
        () =>
          !body().includes("wachtend") &&
          !task() &&
          document.querySelector('[aria-label="Beheer, Ada"]'),
        "recovery",
      );
      await report("verified");
      return;
    }
    if (localStorage.getItem(marker)) return;
    await wait(() => loginForm()?.querySelector('[name="Password"]'), "form");
    await report("form");
    await report(
      "standalone=" +
        matchMedia("(display-mode: standalone)").matches +
        " Notification=" +
        typeof Notification +
        " PushManager=" +
        typeof PushManager +
        " " +
        navigator.userAgent.slice(0, 180),
    );
    if (!navigator.serviceWorker) throw Error("service worker unavailable");
    await wait(() => loginForm()?.querySelector("button:not([type])"), "login form");
    const form = loginForm();
    const submitter = form.querySelector("button:not([type])");
    form.elements.namedItem("Name").value = "Ada";
    form.elements.namedItem("Password").value = "synthetisch-Ada!";
    form.requestSubmit(submitter);
    await report("login-submitted");
    await wait(
      () => task() && localStorage.getItem("active"),
      "authenticated snapshot",
    );
    phase = "service-worker-ready";
    await navigator.serviceWorker.ready;
    console.info("OS probe service worker ready");
    phase = "signed-in-marker";
    // Let Chrome persist the session separately from the action under test.
    localStorage.setItem(marker, "ready");
    phase = "signed-in-post";
    await report("signed-in");
    phase = "offline-queue";
    if (/Android/.test(navigator.userAgent))
      await new Promise((resolve) => setTimeout(resolve, 35000));
    await report("disconnect");
    let failed = false;
    try {
      await fetch("/api/v1/snapshot");
    } catch {
      failed = true;
    }
    if (!failed) throw Error("network not cut");
    const started = performance.now();
    task().querySelector("button.check").click();
    await wait(
      () => body().includes("1 wachtend") && body().includes("Offline"),
      "queue",
    );

    await report("saved-ms " + Math.round(performance.now() - started));
    await report("queued");
  } catch (error) {
    await report("error " + phase + ": " + error.message.slice(0, 80));
  }
})();
