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
  const task = () =>
    [...document.querySelectorAll("article")].find((x) =>
      x.innerText.includes("Vaatwasser uitruimen"),
    );
  try {
    const marker = "device-probe";
    if (location.search.includes("restart")) {
      if (localStorage.getItem(marker) !== "queued")
        throw Error(
          "profile, active=" + Boolean(localStorage.getItem("active")),
        );
      await wait(
        () => body().includes("1 wachtend") && body().includes("Offline"),
        "offline restart",
      );
      if (!navigator.serviceWorker.controller)
        throw Error("no controlling worker");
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
    await wait(() => document.querySelector("[name=Name]"), "form");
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
    await navigator.serviceWorker.ready;
    document.querySelector("[name=Name]").value = "Ada";
    document.querySelector("[name=Password]").value = "synthetisch-Ada!";
    document.querySelector("form button").click();
    await wait(
      () => task() && localStorage.getItem("active"),
      "authenticated snapshot",
    );
    await report("disconnect");
    let failed = false;
    try {
      await fetch("/api/v1/snapshot");
    } catch {
      failed = true;
    }
    if (!failed) throw Error("network not cut");
    task().querySelector("button.check").click();
    await wait(
      () => body().includes("1 wachtend") && body().includes("Offline"),
      "queue",
    );
    localStorage.setItem(marker, "queued");
    await report("queued");
  } catch (error) {
    await report("error " + error.message.slice(0, 80));
  }
})();
