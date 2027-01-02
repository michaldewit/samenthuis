import { referenceExterior } from "./referenceHouse";
import { roomIDs, rooms } from "./roomCatalogue";
import { historyKey, useOlderTasks } from "./features/task-history";
import { houseProjection, paintedHouse, sharedRooms } from "./houseProjection";
import { TaskDetail, dropText, type CompletionEffort, type Task } from "./features/task-detail";
import { SceneBoundary } from "./SceneBoundary";
import type { HouseholdLayout } from "./features/household-layout";
import { CustomTaskForm, TaskObjectForm, type ObjectBinding, type PhysicalRoom } from "./features/task-object";
import { RoomTasks, tasksInRoom } from "./roomTasks";
import { Neighbourhood } from "./facade";
import { CloudChip, cloudNames, type Cloud } from "./clouds";
import type { Week as GrowthWeek } from "./together";
import { SillEntry, SillToggle, Windowsill, type Garden, type Tend } from "./features/growth";
import { AccountAccess } from "./features/account";
import { Now, levels, available, type Budget } from "./now";
import {
  BookOpen, Droplet, Store, House, Flower2, CalendarDays, HardDrive, Compass,
  LogOut,
  History,
  Plus,
  CalendarOff,
  SlidersHorizontal,
  Clock3,
  ChevronDown,
  Settings2,
  ShoppingBasket,
  ChartNoAxesColumn,
  Apple,
  Package,
  Milk,
  Wheat,
  Carrot,
  Banana,
} from "lucide-react";
import {
  Dock,
  Hero,
  Avatar,
  Tile,
  Week,
  Circle,
  Sheet,
  date,
  type View,
} from "./ui";
import { Editor, type Plan } from "./schedule";
import { Fragment, Suspense, lazy, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { get, del } from "idb-keyval";
import {
  exclusive,
  cache,
  pending,
  browserIdentity,
  enqueue,
  remove,
  type Action,
} from "./queue";
if ("serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js");
let serial = Promise.resolve();
let generation = 0;
function remember(actor: string) {
  try {
    return localStorage.getItem("private:" + actor) !== "off";
  } catch {
    return false;
  }
}
const channel =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("samenthuis-queue")
    : null;
async function request(path: string, init: RequestInit = {}) {
  return fetch(api + path, { ...init, signal: AbortSignal.timeout(10000) });
}
function careHint(t?: Template) {
  return t?.last
    ? "Laatst bevestigd: " +
        new Date(t.last).toLocaleString("nl-NL", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Europe/Amsterdam",
        }) +
        " · " +
        t.by
    : "Nog geen bevestiging";
}
type Template = {
  binding?: ObjectBinding | null;
  dropsMax?: number;
  by: string | null;
  id: string;
  title: string;
  minutes: number;
  load: string;
  physical?: string;
  room?: string | null;
  enabled: number;
  care: number;
  last: number | null;
  version: number;
};
type State = {
  historyBefore?: string;
  olderHistory?: boolean;
  offlineHistory?: Task[];
  growthUnavailable?:boolean;
  garden?: Garden;
  cloud?: Cloud;
  absences: {
    id: string;
    actor: string;
    name: string;
    start: string;
    end: string;
  }[];
  today: string;
  plans: Plan[];
  push: string;
  templates: Template[];
  balance: {
    name: string;
    planned: number;
    assigned: number;
    actual: number;
  }[];
  items: {
    id: string;
    label: string;
    quantity: string;
    version: number;
    state: string;
  }[];
  session: {
    Rev: number;
    Actor: string;
    Name: string;
    Epoch: string;
    CSRF: string;
  };
  tasks: Task[];
  physicalRooms?: PhysicalRoom[] | null;
  layout?: HouseholdLayout | null;
};
const groups: [string, RegExp][] = [
  ["Groente en fruit", /appel|banaan|tomaat|wortel|sla|peer|komkommer|fruit/i],
  ["Brood en beleg", /brood|bolletje|jam|boterham/i],
  ["Zuivel", /^(melk|kaas|yoghurt|kwark|boter)/i],
  ["Overig", /.*/],
];
const api = "/api/v1/";
const LayoutForm = lazy(() => import("./features/household-layout"));
const RoomScene = lazy(() => import("./roomScene"));
const RoomFacade = lazy(() => import("./roomScene").then(module => ({default: module.RoomFacade})));
const Miniature = lazy(() => import("./miniature"));
const HousePanel = lazy(() => import("./house"));
const OutsidePanel = lazy(() => import("./outside"));
const GardenShop = lazy(() =>
  import("./shop").then((module) => ({ default: module.GardenShop })),
);
const RealPlants = lazy(() =>
  import("./shop").then((module) => ({ default: module.RealPlants })),
);
const PlantBook = lazy(() =>
  import("./collection").then((module) => ({ default: module.PlantBook })),
);
const Appreciation = lazy(() =>
  import("./together").then((module) => ({ default: module.Appreciation })),
);
const Recap = lazy(() =>
  import("./together").then((module) => ({ default: module.Recap })),
);
type TaskOrigin = { kind: "today" } | { kind: "house" | "miniature" | "rooms" | "explore-room"; room: string };

function App() {
  const [takeover, setTakeover] = useState<{id: string; version: number}>();
  const [thanks, setThanks] = useState("");
  const [budget, change] = useState<Budget | null>(null);
  const [view, choose] = useState<View>("Vandaag");
  const [fromGarden, setFromGarden] = useState("");
  const visitGarden = (next:string)=>{setFromGarden(sheet);open(next)};
  const [place, setPlace] = useState("");
  const [room, chooseRoom] = useState("Woonkamer");
  const [fromMiniature, setFromMiniature] = useState(false);
  const [worldTitle,setWorldTitle]=useState("Ons huis");
  const worldBack=useRef<(()=>void)|undefined>(undefined);
  const [miniatureRoom,setMiniatureRoom]=useState("");
  const [taskRoute, setTaskRoute] = useState<{ id: string; origin: TaskOrigin }>();
  const [roomTasksExpanded, expandRoomTasks] = useState(false);
  const [taskRoom, chooseTaskRoom] = useState("");
  const [sceneSelection, setSceneSelection] = useState<{ room: string; object?: string }>();
  const [templateDraft, previewTemplate] = useState<{ id: string; title: string }>();
  const roomEntry = useRef<HTMLButtonElement>(null);
  const exploreEntry = useRef<HTMLButtonElement>(null);
  const exploreOpener = useRef<"entry"|"hero">("entry");
  const [exploreRoom, setExploreRoom] = useState("");
  const [exploreCutaway, setExploreCutaway] = useState<false|true|"illustration">(false);
  const [exploreStorey, setExploreStorey] = useState<number|"all">(0);
  const [sheet, setSheet] = useState("");
  const open = (next: string) => {
    setTaskRoute(undefined);
    if(next==="miniature"){setMiniatureRoom("");setWorldTitle("Ons huis");}
    setSheet(next);
  };
  const arrange = (slot = "") => {
    setFromMiniature(false);
    setPlace(slot);
    chooseRoom("Woonkamer");
    expandRoomTasks(false);
    setMiniatureRoom("");
    open("house");
  };
  const openTask = (id: string, origin: TaskOrigin = { kind: "today" }) => {
    setTaskRoute({ id, origin });
    setSheet("task-detail");
  };
  const openRoomTask = (id: string, worldRoom?: string) => {
    openTask(id, worldRoom ? { kind: "miniature", room: worldRoom } : { kind: "house", room });
  };
  const closeTask = () => {
    const origin = taskRoute?.origin;
    if (origin && origin.kind !== "today" && origin.kind !== "explore-room") expandRoomTasks(true);
    if (origin?.kind === "miniature") {
      setMiniatureRoom(origin.room);
      setTaskRoute(undefined);
      setSheet("miniature");
    } else {
      if (origin?.kind === "house") chooseRoom(origin.room);
      if (origin?.kind === "rooms") chooseTaskRoom(origin.room);
      open(origin?.kind === "house" || origin?.kind === "rooms" || origin?.kind === "explore-room" ? origin.kind : "");
    }
  };
  const [selected, select] = useState("");
  const [owner, filter] = useState("");
  const [recent, track] = useState<Task>();
  const close = () => open("");
  const closeRooms = () => {
    close();
    requestAnimationFrame(() => roomEntry.current?.focus({ preventScroll: true }));
  };

  function beginExplore(source:"entry"|"hero") {
    exploreOpener.current = source;
    setExploreRoom("");
    setExploreCutaway(false);
    setExploreStorey(0);
    open("explore");
  }

  const closeExplore = () => {
    close();
    requestAnimationFrame(() => {
      const hero = exploreOpener.current==="hero" && document.querySelector<HTMLButtonElement>(".heroHouseKey");
      (hero || exploreEntry.current)?.focus({preventScroll:true});
    });
  };

  function visit(next: View) {
    close();
    setTakeover(undefined);
    select("");
    change(null);
    filter("");
    track(undefined);
    choose(next);
    showHistory(false);
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  const [loading, load] = useState(true);
  const [quick, toggle] = useState(false),
    [light, limit] = useState(false),
    [history, showHistory] = useState(false);
  const [state, set] = useState<State>(),
    [message, notify] = useState("");
  const [setupState, setSetupState] = useState<
    "checking" | "available" | "unavailable" | "error"
  >("checking");
  const queueWrites = useRef(0);
  const [queue, show] = useState<Action[]>([]),
    [conflict, check] = useState(false);
  useEffect(() => {
    close();
    track(undefined);
    filter("");
    select("");
    change(null);
  }, [state?.session.Actor]);
  useEffect(() => {
    let active = true;
    if (state?.session.Actor) {
      setSetupState("unavailable");
      return () => {
        active = false;
      };
    }
    void request("setup")
      .then(async (response) => {
        if (!response.ok) throw Error("setup status unavailable");
        const result: { available: boolean } = await response.json();
        if (active)
          setSetupState(result.available ? "available" : "unavailable");
      })
      .catch(() => {
        if (active) setSetupState("error");
      });
    return () => {
      active = false;
    };
  }, [state?.session.Actor]);
  const [saving, save] = useState<Action>();
  const [storage, setStorage] = useState(true);
  const [failed, setFailed] = useState<{ actor: string; action: Action }>();
  const unsaved = useRef<typeof failed>(undefined);
  function retry(value?: typeof failed) {
    unsaved.current = value;
    setFailed(value);
  }
  function run(fn: () => Promise<void>) {
    const stamp = generation;
    serial = serial
      .then(() =>
        exclusive(async () => {
          if (stamp === generation) await fn();
        }),
      )
      .catch(() => {
        setStorage(false);
        notify("Lokale opslag niet beschikbaar. Controleer de laatste stand.");
      });
    return serial;
  }
  function refresh() {
    return run(async () => {
      const start = generation;
      let r: Response;
      try {
        r = await request("snapshot", { headers: { "X-SamenThuis-Snapshot": "compact" } });
      } catch {
        if (start !== generation) return;
        const actor = localStorage.getItem("active");
        if (actor && remember(actor)) {
          const saved = await get<State>("state:" + actor);
          if (start !== generation || localStorage.getItem("active") !== actor) return;
          if (saved?.session.Actor === actor) {
            set(saved);
            const observed = queueWrites.current;
            const queued = await pending(actor);
            if (start !== generation || localStorage.getItem("active") !== actor) return;
            if (observed === queueWrites.current) show(queued);
          }
        }
        notify("Offline · laatste bevestigde stand");
        return;
      }
      if (start !== generation) return;
      if (r.status === 401) {
        set(undefined);
        choose("Vandaag");
        showHistory(false);
        toggle(false);
        limit(false);
        show([]);
        retry(undefined);
        localStorage.removeItem("active");
        return;
      }
      if (!r.ok) {
        notify("Ophalen mislukt");
        return;
      }
      const data: State = await r.json(),
        actor = data.session.Actor;
      if (start !== generation) return;
      set(data);
      notify("");
      check(false);
      if (!remember(actor)) {
        show([]);
        return;
      }
      try {
        const observed = queueWrites.current;
        const q = await pending(actor);
        if (start !== generation) return;
        if (observed === queueWrites.current) show(q);
        let confirmed = data.session;
        const observe = async (State: string) => {
          try {
            const Device = await browserIdentity(actor);
            if (start !== generation) return;
            await request("sync-observation", {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-CSRF": confirmed.CSRF },
              body: JSON.stringify({ Device, State, Epoch: confirmed.Epoch, Revision: confirmed.Rev }),
            });
          } catch {
            // An unavailable observation is never treated as synchronization.
          }
        };
        let storageVerified = true;
        try {
          await cache(data);
          if (start !== generation) return;
          localStorage.setItem("active", actor);
          setStorage(true);
        } catch {
          storageVerified = false;
          setStorage(false);
        }
        for (const a of q) {
          if (a.Epoch !== data.session.Epoch) {
            check(true);
            notify("Herstelde database. Controleer de oude actie.");
            await observe("conflict");
            return;
          }
          let result: Response;
          try {
            result = await request("actions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-CSRF": data.session.CSRF,
              },
              body: JSON.stringify(a),
            });
          } catch {
            notify("Offline");
            return;
          }
          if (!result.ok) {
            const rejected = [400, 409].includes(result.status);
            check(rejected);
            await observe(rejected ? "conflict" : "pending");
            notify("Controleer de laatste stand.");
            return;
          }
          const receipt = await result.json();
          let latest: State;
          try {
            const response = await request("snapshot", { headers: { "X-SamenThuis-Snapshot": "compact" } });
            if (!response.ok) return;
            latest = await response.json();
          } catch {
            notify("Wacht op bevestigde stand");
            return;
          }
          if (
            start !== generation ||
            latest.session.Actor !== actor ||
            latest.session.Epoch !== a.Epoch ||
            latest.session.Rev < (receipt.Rev ?? 0)
          )
            return;
          confirmed = latest.session;
          set(latest);
          await cache(latest);
          await remove(actor, a.ID);
          const observed = queueWrites.current;
          const remaining = await pending(actor);
          if (start !== generation) return;
          if (observed === queueWrites.current) show(remaining);
          channel?.postMessage(actor);
        }
        const queueState = !storageVerified || unsaved.current?.actor === actor ? "unknown" :
          (await pending(actor)).length ? "pending" : "empty";
        await observe(queueState);
      } catch {
        setStorage(false);
      }
    });
  }
  useEffect(() => {
    void refresh().finally(() => load(false));
    const reload = () => void refresh();
    window.addEventListener("online", reload);
    window.addEventListener("offline", reload);
    window.addEventListener("focus", reload);
    const sessionChanged = (event:StorageEvent) => {
      if (event.storageArea !== localStorage || (event.key !== null && event.key !== "active")) return;
      generation++;
      set(undefined);
      choose("Vandaag");
      showHistory(false);
      toggle(false);
      limit(false);
      location.reload();
    };
    window.addEventListener("storage", sessionChanged);
    // WebKit may suspend a background tab and defer its BroadcastChannel messages.
    const resume = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", resume);
    if (channel) channel.onmessage = reload;
    const timer = setInterval(reload, 30000);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", reload);
      window.removeEventListener("offline", reload);
      window.removeEventListener("focus", reload);
      window.removeEventListener("storage", sessionChanged);
      if (channel) channel.onmessage = null;
    };
  }, []);
  useEffect(() => {
    if (!state) return;
    const stream = new EventSource(api + "events");
    stream.onmessage = () => void refresh();
    return () => stream.close();
  }, [state?.session.Actor]);
  async function send(path: string, body: object) {
    if (path === "logout") {
      const actor = state!.session.Actor;
      return run(async () => {
        try {
          if ((await pending(actor)).length) {
            notify("Synchroniseer eerst de wachtrij.");
            return;
          }
        } catch {
          if (
            !confirm(
              "Wachtrij niet leesbaar. Uitloggen zonder lokale acties te wissen?",
            )
          )
            return;
        }
        try {
          const r = await request("logout", {
            method: "POST",
            headers: { "X-CSRF": state!.session.CSRF },
          });
          if (!r.ok && r.status !== 401) throw Error();
        } catch {
          notify("Uitloggen niet bevestigd. Controleer de verbinding.");
          return;
        }
        generation++;
        set(undefined);
        choose("Vandaag");
        showHistory(false);
        toggle(false);
        limit(false);
        show([]);
        retry(undefined);
        localStorage.removeItem("active");
        await Promise.all([del("state:" + actor), del(historyKey(actor))]);
      });
    }
    try {
      const r = await request(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF": state?.session.CSRF || "",
        },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        notify(
          path === "session"
            ? "Aanmelden mislukt. Probeer het straks opnieuw."
            : path === "logout"
              ? "Uitloggen niet bevestigd. Controleer de verbinding."
              : "Wijziging geweigerd. Controleer de laatste stand.",
        );
        return;
      }
      if (path === "session" || ("ID" in body && body.ID === unsaved.current?.action.ID)) retry(undefined);
      notify("");
      await refresh();
      return true;
    } catch {
      notify("Geen verbinding");
    }
  }
  async function createAccounts(accounts: {
    Name: string;
    Password: string;
    PartnerName: string;
    PartnerPassword: string;
  }): Promise<string | undefined> {
    try {
      const response = await request("setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(accounts),
      });
      if (response.status === 400)
        return "Gebruik verschillende namen en twee wachtwoorden van 14–256 tekens.";
      if (response.status === 409) {
        setSetupState("unavailable");
        return "De server is al ingesteld. Meld je aan met een bestaand account.";
      }
      if (response.status === 404) {
        setSetupState("unavailable");
        return "Eerste instelling is uitgeschakeld. Start de server lokaal met ST_SETUP=on.";
      }
      if (!response.ok) return "Accounts aanmaken is mislukt. Probeer het opnieuw.";
      setSetupState("unavailable");
      return undefined;
    } catch {
      return "Geen verbinding. Controleer of de lokale server actief is.";
    }
  }
  function act(
    t: { id: string; version: number },
    Kind: string,
    payload?: string | CompletionEffort,
  ) {
    return submitAction({
      ID: crypto.randomUUID(), Kind, Target:t.id, Version:t.version,
      Epoch:state!.session.Epoch, At:Date.now(),
      ...(typeof payload==="string" ? {Quantity:payload} : payload),
    });
  }
  async function submitAction(a:Action) {
    if (failed) {
      notify("Controleer eerst de niet opgeslagen actie.");
      return;
    }
    if (
      !remember(state!.session.Actor) ||
      !["done", "buy", "add", "createCustomTask", "facade", "homeMove", "homeUndo"].includes(a.Kind)
    )
      return send("actions", a);
    const actor = state!.session.Actor,
      stamp = generation;
    if (saving) return;
    if (!storage) {
      retry({ actor, action: a });
      return;
    }
    // Start the local transaction directly on tap, ahead of network requests
    // or a Web Lock held by another tab. Delivery still uses the serial lock.
    save(a);
    return enqueue(actor, a)
      .then(
        (list) => {
          if (stamp !== generation) return;
          queueWrites.current++;
          show(list);
          channel?.postMessage(actor);
          void refresh();
          return true;
        },
        () => {
          if (stamp !== generation) return;
          setStorage(false);
          retry({ actor, action: a });
        },
      )
      .finally(() => save(undefined));
  }
  async function reminder(Enabled: boolean) {
    try {
      if (!state || !("PushManager" in window)) throw Error();
      if (Enabled && (await Notification.requestPermission()) !== "granted")
        throw Error();
      const manager = (await navigator.serviceWorker.ready).pushManager;
      const subscription =
        (await manager.getSubscription()) ||
        (Enabled
          ? await manager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: state.push,
            })
          : null);
      if (subscription) {
        await send("push", { Enabled, Subscription: subscription });
        if (!Enabled) await subscription.unsubscribe();
      }
    } catch {
      notify("Meldingen niet beschikbaar. Je kunt doorgaan zonder meldingen.");
    }
  }
  function manage(
    Kind: string,
    t: { id: string; version: number },
    fields: object = {},
  ) {
    return send("actions", {
      Kind,
      Target: t.id,
      Version: t.version,
      Epoch: state!.session.Epoch,
      ID: crypto.randomUUID(),
      ...fields,
    });
  }
  const tend: Tend = async (Kind, Target, Version, fields) => {
    const session = state?.session;
    if (!session) return;
    if (["facade","homeMove","homeUndo"].includes(Kind)) {
      await submitAction({Kind,Target,Version,...fields,ID:crypto.randomUUID(),Epoch:session.Epoch,At:Date.now()});
      return;
    }
    if (Kind === "vitalityArchive" && fields.Quantity === "confirm") {
      try {
        if (!storage || saving || unsaved.current || !remember(session.Actor) ||
            (await pending(session.Actor)).length) throw Error();
        const Device = await browserIdentity(session.Actor);
        const report = await request("sync-observation", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF": session.CSRF },
          body: JSON.stringify({ Device, State: "empty", Epoch: session.Epoch, Revision: session.Rev }),
        });
        if (!report.ok) throw Error();
      } catch {
        notify("Controleer de lokale synchronisatie voordat je archiveert.");
        return;
      }
    }
    await send("actions", { Kind, Target, Version, Epoch: session.Epoch, ID: crypto.randomUUID(), ...fields });
  };
  async function loadWeek(day:string): Promise<GrowthWeek|undefined> {
    try {
      const response=await request("recap?day="+encodeURIComponent(day));
      if (response.ok) return await response.json();
      notify("Deze week kon niet worden opgehaald.");
    } catch {
      notify("Geen verbinding. De recente overzichten blijven beschikbaar.");
    }
  }
  async function photo(id:string, version:number, file?:File) {
    try {
      const response = await request("plant-photo/" + encodeURIComponent(id) + "?version=" + version + (file ? "" : "&delete=1"), {
        method:"POST", body:file, headers:{"X-CSRF":state!.session.CSRF}
      });
      if (!response.ok) {
        notify(response.status===409 ? "Deze plant is net gewijzigd. Open de laatste stand." : "Foto geweigerd. Kies JPEG of PNG binnen de aangegeven grenzen.");
        return;
      }
      await refresh();
    } catch {notify("Geen verbinding. De foto is niet bevestigd.");}
  }
  const detailTask = taskRoute && state?.tasks.find(t => t.id === taskRoute.id && ["open", "review"].includes(t.status));
  useEffect(() => {
    // A peer can complete an open task while its detail is on screen.
    if (!state || !taskRoute || detailTask) return;
    closeTask();
    if (taskRoute.origin.kind === "today") {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }));
    }
  }, [state, taskRoute, detailTask]);
  const day = selected || state?.today || "";
  const shopping = state?.items.filter((i) => i.state === "open") ?? [];
  const names = state?.balance.map((b) => b.name) ?? [];
  const active =
    state?.tasks.filter(
      (t) => t.day === state.today || ["open", "review"].includes(t.status),
    ) ?? [];
  const done = active.filter((t) => t.status === "done").length;
  const finished =
    state?.tasks.filter((t) => t.status === "done" || t.status === "skipped") ??
    [];
  const last = finished.find(
    (t) =>
      t.status === "done" &&
      t.id === recent?.id &&
      t.version === recent.version + 1 &&
      t.who === state?.session.Name,
  );
  const earned = state?.garden?.Visible && !message && !queue.length ? last?.dropsEarned : null;
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => track(undefined), 8000);
    return () => clearTimeout(timer);
  }, [last?.id]);
  const finish = (t: Task, effort?:CompletionEffort) => {
    closeTask();
    track(t);
    void act(t, "done", effort);
  };
  const enterHistory = () => {
    visit("Vandaag");
    showHistory(true);
  };
  const household = state?.garden?.Visible ? state.garden.House : undefined;
  const layout = state?.layout;
  const physicalHouse = layout?.skins?.[layout.dwelling] ? houseProjection(layout) : undefined;
  const illustratedHouse = physicalHouse && paintedHouse(physicalHouse);
  const masterRooms = sharedRooms(illustratedHouse,physicalHouse);
  const streetHome = household && {
    physical:physicalHouse,
    planted:new Set(household.Objects.filter(item=>item.Kind==="plant" && item.Slot.startsWith("v:")).map(item=>item.Slot)),
    facade:household.Facade,season:household.Everyday ? "" : household.Season,cloud:state?.cloud?.ID,
    windows:Object.fromEntries(household.Objects.filter(o=>o.Slot.startsWith("raam-")).map(o=>[[36,9,63][Number(o.Slot.slice(-1))],o.Model])),
    winter: !household.Everyday && household.Season==="winter",
    anniversary: !household.Everyday && household.Anniversary,
    balcony: household.Objects.some(o=>o.Slot==="balkon"),
    roof: household.Objects.some(o=>o.Slot==="dak" || o.Slot==="dakrand"),
    garden: household.Objects.some(o=>["tuinbed","terras","tuinvaas"].includes(o.Slot)),
  };
  const blocked = new Set(queue.map((a) => a.Target));
  if (saving) blocked.add(saving.Target);
  const now = Date.now();
  const choices =
    budget && state
      ? state.tasks.filter((t) => available(t, budget, blocked, now))
      : [];
  const offlineHistory = message.startsWith("Offline") || !navigator.onLine;
  const olderTasks = useOlderTasks(
    state?.session, state?.olderHistory ? state.historyBefore : undefined,
    history, offlineHistory, request, refresh,
  );
  const currentHistoryIDs = new Set(history ? state?.tasks.map(task => task.id) : []);
  const combinedHistory = history ? (state?.tasks ?? [])
    .filter(task => !["open", "review"].includes(task.status))
    .sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id))
    .concat([...olderTasks.rows, ...(offlineHistory ? state?.offlineHistory ?? [] : [])].filter(task => {
      if (currentHistoryIDs.has(task.id)) return false;
      currentHistoryIDs.add(task.id);
      return true;
    })) : [];
  const visible =
    budget && state
      ? [
          ...choices,
          ...state.tasks.filter(
            (t) => t.care && ["open", "review"].includes(t.status),
          ),
        ]
      : history ? combinedHistory : (state?.tasks.filter((t) =>
          ["open", "review"].includes(t.status) &&
              (t.care ||
                ((!owner || (t.who || "Samen") === owner) &&
                  (!quick || t.minutes <= 15) &&
                  (!light || t.load === "laag"))),
        ) ?? []);
  const taskDetails = (task:Task, current:State) => (
    <TaskDetail t={task} message={message} close={taskRoute?.origin.kind === "rooms" ? closeRooms : taskRoute?.origin.kind === "explore-room" ? closeTask : close} cancel={closeTask}
      back={taskRoute && taskRoute.origin.kind !== "today" ? closeTask : undefined}
      growthVisible={!!current.garden?.Visible}
      careStatus={careHint(current.templates.find(template=>template.id===task.template))}
      blocked={!!saving || !!failed || blocked.has(task.id)}
      complete={effort=>finish(task,effort)}
      change={kind=>{
        closeTask();
        if(kind==="take")setTakeover(task);
        void act(task,kind);
      }}/>
  );
  const taskRooms: PhysicalRoom[] = state?.physicalRooms ?? rooms.map(name => ({ id: name, name, kind: roomIDs[name], legacyId: roomIDs[name] }));
  const archivedIDs = new Set(state?.layout?.rooms.filter(room => room.archived).map(room => room.id));
  const retiredAliases = new Set(state?.layout?.rooms.filter(room => room.archived).map(room => room.legacyId));
  const currentAliases = new Set(taskRooms.map(room => room.legacyId));
  const orphaned = archivedIDs.size ? state?.tasks.filter(task => task.status !== "done" &&
    (task.binding ? archivedIDs.has(task.binding.roomId) :
      !!task.roomIds?.some(id => retiredAliases.has(id)) && !task.roomIds.some(id => currentAliases.has(id)))) ?? [] : [];
  const showOrphans = (taskRoom === "niet-toegewezen" || archivedIDs.has(taskRoom)) && orphaned.length > 0;
  const activeTaskRoom = taskRooms.find(item => item.id === taskRoom) ?? taskRooms[0];
  const exploringRoom = sheet === "explore-room" || (sheet === "task-detail" && taskRoute?.origin.kind === "explore-room");
  const currentExploreRoom = exploringRoom ? taskRooms.find(item => item.id === exploreRoom) : undefined;
  const placementWaiting = queue.some(action => action.Kind === "homeMove" || action.Kind === "homeUndo");
  const physicalFloors = new Set(taskRooms.flatMap(room => room.places?.filter(place=>place.floor).map(place=>place.id) ?? []));
  const catRoom = taskRooms.find(item=>item.kind==="woonkamer" && masterRooms.has(item.id)) ??
    taskRooms.find(item=>item.kind==="woonkamer");
  const roomContent = (model: State, chosen: PhysicalRoom | undefined, origin: "rooms" | "explore-room", unassigned = false) => {
    const legacy = rooms.find(name => roomIDs[name] === chosen?.legacyId) ?? "";
    const object = !unassigned && sceneSelection?.room === chosen?.id ? sceneSelection?.object : undefined;
    const notice = completionNotice(true, legacy, chosen?.id);
    return <div className={origin === "explore-room" ? "exploreRoom" : undefined}>
      {!unassigned && chosen &&
        <SceneBoundary key={"scene:" + chosen.id} fallback={null}>
          <Suspense fallback={null}>
            <RoomScene room={chosen} tasks={model.tasks} selected={object}
              pick={value => {
                setSceneSelection({room:chosen.id,object:value});
                expandRoomTasks(!!value);
              }}
              garden={model.garden} tend={tend} cloud={model.cloud?.ID} showCat={chosen.id === catRoom?.id} today={model.today} paintedPilot={!!illustratedHouse} masterCamera={masterRooms.get(chosen.id)} useAngledRoom={origin==="explore-room" && exploreCutaway===true && exploreStorey!=="all"} illustration={origin==="explore-room" && exploreCutaway==="illustration"} physicalFloors={physicalFloors} physicalRooms={taskRooms} placementWaiting={placementWaiting} pending={queue.length > 0 || !!saving || !!failed}/>
          </Suspense>
        </SceneBoundary>}
      <div className="exploreTasks">
        <RoomTasks key={unassigned ? "niet-toegewezen" : chosen?.id} unassigned={unassigned ? orphaned : undefined}
          objectId={object} physicalId={chosen?.id} room={legacy} tasks={model.tasks} waiting={blocked}
          openTask={id => openTask(id, {kind:origin, room:unassigned ? "niet-toegewezen" : chosen?.id ?? ""})} plain
          expanded={roomTasksExpanded} initiallyOpen={origin==="explore-room"} showConfirmation={!notice}/>
        {notice}
      </div>
    </div>;
  };
  const completionNotice = (inRoom: boolean, visibleRoom?:string, physicalId?:string) => (
    last && (!inRoom || (last.binding && physicalId ? last.binding.roomId === physicalId : visibleRoom && tasksInRoom([last],visibleRoom).length>0)) && (!last.child || !!earned) && !history && (
      <div role="status" className={inRoom ? "roomCompletion" : "toast"}>
        <span>{last.title} afgerond
        {!!earned && <small className="growthNotice"> · +{dropText(earned)} voor je plant{last.earnedBoost && cloudNames[last.earnedBoost] && " · "+cloudNames[last.earnedBoost]}</small>}</span>
        {state?.garden?.Visible && state.garden.Together && !message && !queue.length && <button onClick={()=>{setThanks(last.id);visitGarden("flower");}}>Stuur een bloem</button>}
        {!!earned && <button onClick={()=>{track(undefined);open("sill")}}>Bekijk je plant</button>}
        {!last.child && <button
          onClick={() => {
            track(undefined);
            act(last, "undo");
          }}
        >
          Ongedaan maken
        </button>}
      </div>
    )
  );
  return (
    <Neighbourhood.Provider value={streetHome}>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => visit("Vandaag")}>
            <img width="34" src="/icon.svg" alt="" />
            SamenThuis
          </button>
          {state && (
            <>
              <Dock view={view} choose={visit} />
              <div className="tools">
                <button
                  className="ico"
                  aria-label="Historie"
                  onClick={enterHistory}
                >
                  <History />
                </button>
                <button
                  className="avatar"
                  aria-label={"Beheer, " + state.session.Name}
                  onClick={() => open("profile")}
                >
                  <Avatar
                    big
                    name={state.session.Name}
                    n={names.indexOf(state.session.Name)}
                  />
                </button>
              </div>
            </>
          )}
        </div>
      </header>
      <main className="wrap">
        <p className="notice" role="status">
          {!sheet && (message || (state?.growthUnavailable && "Samen Groeien tijdelijk niet beschikbaar."))}
        </p>
        {!storage && (
          <aside>
            Offline opslag niet beschikbaar. Controleer de verbinding en vrije
            ruimte.
          </aside>
        )}
        {failed && state && failed.actor === state.session.Actor && (
          <aside>
            Niet opgeslagen ·{" "}
            {failed.action.Kind === "add"
              ? failed.action.Target
              : failed.action.Kind.startsWith("home") ? "inrichting" :
                state.tasks.find((t) => t.id === failed.action.Target)?.title || "aankoop"}
            <button onClick={() => void send("actions", failed.action)}>
              Online opnieuw proberen
            </button>
            <button onClick={() => { retry(undefined); void refresh(); }}>Verwerpen</button>
          </aside>
        )}
        {loading && !state ? (
          <p role="status">Even ophalen…</p>
        ) : !state ? (
          <AccountAccess
            setupAvailable={setupState === "available"}
            setupError={setupState === "error"}
            onLogin={async (credentials) => { await send("session", credentials); }}
            onSetup={createAccounts}
          />
        ) : (
          <>
            {saving && (
              <aside role="status">Bezig met opslaan. Houd de app open.</aside>
            )}
            {queue.length > 0 && (
              <aside>
                Lokaal opgeslagen · {queue.length} wachtend ·{" "}
                {queue
                  .map((a) =>
                    a.Kind === "add"
                      ? a.Target + " " + (a.Quantity || "")
                      : a.Kind === "createCustomTask"
                        ? "Nieuwe taak " + a.Title
                        : a.Kind.startsWith("home")
                        ? "Inrichting"
                        : a.Kind === "buy"
                        ? "Aankoop " +
                          (state.items.find((i) => i.id === a.Target)?.label ||
                            "")
                        : "Afronding " +
                          (state.tasks.find((t) => t.id === a.Target)?.title ||
                            ""),
                  )
                  .join(", ")}
                {conflict && (
                  <button
                    onClick={async () => {
                      if (confirm("Deze actie definitief verwijderen?")) {
                        void run(async () => {
                          await remove(state.session.Actor, queue[0].ID);
                          channel?.postMessage(state.session.Actor);
                          void refresh();
                        });
                      }
                    }}
                  >
                    Conflict controleren · eerste actie verwerpen
                  </button>
                )}
              </aside>
            )}

            {view === "Vandaag" && !history ? (
              <Hero
                today={state.today}
                growing={state.garden?.Visible}
                onCloud={()=>open("weather")}
                cloud={state.garden?.Visible ? state.cloud : undefined}
                home={streetHome}
                physical={physicalHouse}
                onHouse={illustratedHouse || (physicalHouse && referenceExterior(physicalHouse)) ? ()=>beginExplore("hero") : household ? ()=>open("miniature") : undefined}
                done={done}
                total={active.filter((t) => t.status !== "skipped").length}
              />
            ) : (
              <div className="pageTitle narrow">
                <h1 tabIndex={-1}>{history ? "Historie" : view}</h1>
                {history ? (
                  <button className="filter" onClick={() => visit("Vandaag")}>
                    Terug
                  </button>
                ) : view === "Planning" ? (
                  <button className="filter" onClick={() => open("absence")}>
                    <CalendarOff />
                    Afwezigheid
                  </button>
                ) : view === "Boodschappen" ? (
                  <span className="count">{shopping.length}</span>
                ) : null}
              </div>
            )}
            <section
              className="narrow shopping"
              hidden={view !== "Boodschappen"}
            >
              <form
                className="addProduct"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const values = new FormData(form);
                  const label = String(values.get("label"));
                  const quantity = String(values.get("qty"));
                  void act({id:label,version:0},"add",quantity).then(stored=>{
                    if(!stored || !form.isConnected)return;
                    const current=new FormData(form);
                    if(current.get("label")===label && current.get("qty")===quantity)form.reset();
                  });
                }}
              >
                <input
                  aria-label="Product"
                  placeholder="Product toevoegen"
                  name="label"
                  required
                  maxLength={80}
                />
                <input
                  aria-label="Hoeveelheid"
                  name="qty"
                  placeholder="Hoeveelheid"
                  maxLength={32}
                />
                <button
                  disabled={!!saving || !!failed}
                  className="ico"
                  aria-label="Toevoegen"
                >
                  <Plus />
                </button>
              </form>
              <p>Vul eventueel ook de hoeveelheid in.</p>
              {groups.map(([label], i) => {
                const items = shopping.filter(
                  (x) => groups.findIndex(([, re]) => re.test(x.label)) === i,
                );
                return items.length ? (
                  <section key={label}>
                    <h2>{label}</h2>
                    <div className="panel">
                      {items.map((x) => {
                        const I = /banaan/i.test(x.label)
                          ? Banana
                          : /appel/i.test(x.label)
                            ? Apple
                            : [Carrot, Wheat, Milk, Package][i];
                        return (
                          <div className="groceries" key={x.id}>
                            <div className="food">
                              <I className={"prod prod" + i} />
                              <span>{x.label}</span>
                              <small>{x.quantity}</small>
                            </div>
                            <Circle
                              label={"Gekocht · " + x.label}
                              disabled={
                                !!saving ||
                                !!failed ||
                                queue.some((a) => a.Target === x.id)
                              }
                              click={() => act(x, "buy")}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ) : null;
              })}
              {!state.items.some((x) => x.state === "open") && (
                <p className="empty">
                  De lijst is leeg. Wat hebben jullie nodig?
                </p>
              )}
              {state.items.some((x) => x.state === "bought") && (
                <h2>Opnieuw toevoegen</h2>
              )}
              {state.items
                .filter((x) => x.state === "bought")
                .map((x) => (
                  <button
                    key={x.id}
                    onClick={() =>
                      act({ id: x.label, version: 0 }, "add", x.quantity)
                    }
                  >
                    + {x.label} {x.quantity}
                  </button>
                ))}
            </section>

            {view === "Balans" && (
              <section className="narrow">
                <p>Deze week · minuten</p>
                {(["actual", "assigned", "planned"] as const).map(
                  (metric, i) => (
                    <section key={metric} className="panel stats">
                      <h2>
                        {
                          [
                            "Uitgevoerde tijd",
                            "Toegewezen tijd",
                            "Geplande tijd",
                          ][i]
                        }
                      </h2>
                      <div className="bars">
                        {state.balance.map((b, j) => (
                          <div className="metric" key={b.name}>
                            <Avatar n={j} name={b.name} />
                            {b.name}
                            <span className="bar">
                              <span
                                style={{
                                  width:
                                    (100 * b[metric]) /
                                      Math.max(
                                        1,
                                        ...state.balance.map((x) => x[metric]),
                                      ) +
                                    "%",
                                }}
                              />
                            </span>
                            <strong>{b[metric]} min</strong>
                          </div>
                        ))}
                      </div>
                      {!i && <p>Inclusief geschatte minuten.</p>}
                    </section>
                  ),
                )}
              </section>
            )}
            {sheet === "weather" && state.garden?.Visible && state.cloud && (
              <Sheet title={state.cloud.Label} message={message} close={close}>
                <p><CloudChip event={state.cloud}/> {state.cloud.Effect}</p>
                <p>Het spelweer op de oorspronkelijke plandatum bepaalt de bonus. Wachten verandert die niet.</p>
              </Sheet>
            )}
            {sheet === "sill" && state.garden?.Visible && (
              <Sheet message={message} title="Onze vensterbank" close={close}>
                <Windowsill arrange={arrange} garden={state.garden} pending={queue.length > 0 || !!saving || !!failed || Boolean(message)} tend={tend}>
                  <div className="sillLinks">
                    {state.garden.Together && <>
                      <button onClick={()=>{setThanks("");visitGarden("flower");}}><Flower2 aria-hidden="true"/>Stuur een bloem</button>
                      <button onClick={()=>visitGarden("recap")}><CalendarDays aria-hidden="true"/>Week in bloei</button>
                    </>}
                    {state.garden.Book && <button onClick={()=>open("book")}><BookOpen aria-hidden="true"/>Plantenboek</button>}
                    {state.garden.Shop && <button onClick={()=>open("shop")}><Store aria-hidden="true"/>Tuincentrum</button>}
                    {household && <button onClick={()=>arrange()}><House aria-hidden="true"/>Ons huis</button>}
                    {household && <button onClick={()=>open("miniature")}>Bekijk het huis in 3D</button>}
                  </div>
                </Windowsill>
              </Sheet>
            )}
            {sheet === "rooms" && (
              <Sheet title="Kamertaken" close={closeRooms} message={message}>
                <label className="roomPicker">
                  Ruimte
                  <select aria-label="Ruimte" value={showOrphans ? "niet-toegewezen" : activeTaskRoom?.id ?? ""} onChange={e => {
                    chooseTaskRoom(e.target.value);
                    expandRoomTasks(false);
                  }}>
                    {taskRooms.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                    {orphaned.length > 0 && <option value="niet-toegewezen">Niet toegewezen</option>}
                  </select>
                </label>
                {roomContent(state, activeTaskRoom, "rooms", showOrphans)}
              </Sheet>
            )}
            {(sheet === "explore" || exploringRoom) && state.layout && (
              <Sheet fullscreen title={currentExploreRoom?.name ?? (exploreCutaway==="illustration" ? "Getekende doorsnede" : exploreCutaway ? "Binnen in je woning" : "Je woning")} message={message}
                close={closeExplore} back={currentExploreRoom ? () => open("explore") : exploreCutaway ? () => setExploreCutaway(false) : undefined}
                backLabel={currentExploreRoom ? "Terug naar de woning" : "Terug naar buiten"}
                cancel={currentExploreRoom ? () => open("explore") : exploreCutaway ? () => setExploreCutaway(false) : closeExplore}>
                <div className="exploreStage" key={currentExploreRoom?.id ?? "woning"}>
                  {currentExploreRoom ? roomContent(state, currentExploreRoom, "explore-room") : (() => {
                    const enter = (id: string) => {
                      setExploreRoom(id);
                      expandRoomTasks(false);
                      open("explore-room");
                    };
                    const roomList = <div className="exploreRoomList">
                      {taskRooms.map(item => <button key={item.id} type="button" className="option" onClick={() => enter(item.id)}>{item.name}</button>)}
                    </div>;
                    return <SceneBoundary fallback={roomList}>
                      <Suspense fallback={roomList}>
                        <RoomFacade layout={state.layout!} cloud={state.cloud?.ID} garden={state.garden} tasks={state.tasks} today={state.today} openRoom={enter}
                          focusRoom={exploreRoom} storey={exploreStorey} onStorey={setExploreStorey} cutaway={exploreCutaway===true} onOpenCutaway={()=>setExploreCutaway(true)} illustration={exploreCutaway==="illustration"}
                          onIllustration={()=>{setExploreStorey("all");setExploreCutaway("illustration");}} showAll/>
                      </Suspense>
                    </SceneBoundary>;
                  })()}
                  {!currentExploreRoom && orphaned.length > 0 && <button className="option" onClick={() => {
                    chooseTaskRoom("niet-toegewezen");
                    open("rooms");
                  }}>Niet toegewezen</button>}
                </div>
              </Sheet>
            )}
            {detailTask && taskDetails(detailTask, state)}
            {sheet === "flower" && state.garden?.Visible && state.garden.Together && (
              <Sheet back={fromGarden ? ()=>open(fromGarden) : undefined} title="Stuur een bloem" close={close} message={message}>
                <Suspense fallback={<p role="status">Bedankje openen…</p>}><Appreciation model={state.garden.Together} recipient={state.garden.Plants.find(p=>p.Seat>0 && p.Seat!==state.garden?.Seat)?.Resident ?? "je huisgenoot"} task={thanks} tend={tend}/></Suspense>
              </Sheet>
            )}
            {sheet === "book" && state.garden?.Visible && state.garden.Book && (
              <Suspense fallback={<p role="status">Plantenboek openen…</p>}><PlantBook back={()=>open("sill")} close={close} message={message}
                  photos={state.garden.Shop ? ()=>visitGarden("realPlants") : undefined}
                  book={state.garden.Book} house={state.garden.House} seat={state.garden.Seat} tend={tend}
                  climate={state.garden.Climate} pending={queue.length > 0 || !!saving || !!failed || Boolean(message)}/></Suspense>
            )}
            {sheet === "miniature" && household && state.garden && (
              <Sheet title={worldTitle} message={message} close={close}
                cancel={()=>worldBack.current ? worldBack.current() : close()}
                back={worldTitle==="Ons huis"?undefined:()=>worldBack.current?.()}
                backLabel={worldTitle==="Kamers"?"Naar buiten":"Alle kamers"}><SceneBoundary fallback={
                  <div className="roomPanel">
                    <p>De 3D-weergave is niet beschikbaar. Je kunt het huis in 2D openen.</p>
                    <button className="option" onClick={()=>arrange()}>Open huis in 2D</button>
                  </div>
                }><Suspense fallback={<p role="status">Huis openen…</p>}>
                <Miniature completion={name=>completionNotice(true,name)} worldBack={worldBack} title={setWorldTitle} house={household} garden={state.garden} tend={tend} pending={queue.length>0 || !!saving || !!failed}
                  initialRoom={miniatureRoom} edit={()=>{arrange();open("exterior")}}
                  outside={state.garden.Outside?()=>open("outside"):undefined}
                  waiting={blocked} openTask={openRoomTask} tasks={state.tasks} today={state.today} cloud={state.cloud?.ID}
                  enter={value=>{arrange();chooseRoom(value);setFromMiniature(true)}}/>
              </Suspense></SceneBoundary></Sheet>
            )}
            {(sheet === "house" || sheet === "exterior") && household && state.garden && (
              <Sheet back={()=>open(sheet==="exterior"?"house":fromMiniature?"miniature":"sill")} title={sheet==="exterior"?"Uiterlijk":"Ons huis"} close={close} message={message}><Suspense fallback={<p role="status">Huis openen…</p>}><HousePanel
                exterior={sheet==="exterior"} edit={()=>open("exterior")}
                initial={place} garden={state.garden}
                room={room} chooseRoom={value=>{chooseRoom(value);expandRoomTasks(false)}}
                tasks={state.tasks} waiting={blocked} openTask={openRoomTask} tasksExpanded={roomTasksExpanded}
                pending={queue.length>0 || !!saving || !!failed || (sheet!=="exterior" && Boolean(message))} house={household} seat={state.garden.Seat} tend={tend} outside={state.garden.Outside ? ()=>open("outside") : undefined}/></Suspense>{sheet === "house" && completionNotice(true,household.Chapters?.find(chapter=>chapter.ID===room)?.Room ?? room)}</Sheet>
            )}
            {sheet === "outside" && household && state.garden?.Outside && (
              <Sheet title="Onze tuin" close={close} message={message}><Suspense fallback={<p role="status">Tuin openen…</p>}>
                <OutsidePanel model={state.garden.Outside} season={household.Season} everyday={household.Everyday} tasks={state.tasks} tend={tend}
                  back={()=>arrange()} memories={()=>visitGarden("recap")} photos={()=>visitGarden("realPlants")}/>
              </Suspense></Sheet>
            )}
            {sheet === "shop" && state.garden?.Visible && state.garden.Shop && (
              <Sheet back={()=>open("sill")} cancel={()=>open("sill")} backOnly title="Tuincentrum" close={close} message={message}><Suspense fallback={<p role="status">Tuincentrum openen…</p>}><GardenShop shop={state.garden.Shop} seat={state.garden.Seat} tend={tend} rooms={taskRooms} masterRooms={masterRooms}/></Suspense></Sheet>
            )}
            {sheet === "realPlants" && state.garden?.Visible && state.garden.Shop && (
              <Sheet back={fromGarden ? ()=>open(fromGarden) : undefined} title="Echte planten" close={close} message={message}><Suspense fallback={<p role="status">Planten openen…</p>}><RealPlants shop={state.garden.Shop} today={state.today} tend={tend} photo={photo}/></Suspense></Sheet>
            )}
            {sheet === "recap" && state.garden?.Visible && state.garden.Together && (
              <Sheet back={fromGarden ? ()=>open(fromGarden) : undefined} title="Week in bloei" close={close} message={message}>
                <Suspense fallback={<p role="status">Weekoverzicht openen…</p>}><Recap model={state.garden.Together} tend={tend} today={state.today} loadWeek={loadWeek}/></Suspense>
              </Sheet>
            )}
            {sheet === "floorplan" && state.layout && (
              <Sheet message={message} title="Bekijk je woning" close={close} back={() => open("layout")}>
                <SceneBoundary fallback={<button onClick={() => open("rooms")}>Kamertaken</button>}>
                  <Suspense fallback={<p role="status">Woning openen…</p>}>
                    <RoomFacade layout={state.layout} cloud={state.cloud?.ID} garden={state.garden} openRoom={id => {
                      chooseTaskRoom(id);
                      expandRoomTasks(false);
                      open("rooms");
                    }}/>
                  </Suspense>
                </SceneBoundary>
              </Sheet>
            )}
            {sheet === "layout" && state.layout && (
              <Sheet message={message} title="Woning indelen" close={close} back={() => open("profile")}>
                <button className="option" onClick={() => open("floorplan")}>Bekijk je woning</button>
                <SceneBoundary fallback={<p role="status">Woninginstellingen zijn tijdelijk niet beschikbaar.</p>}>
                  <Suspense fallback={<p role="status">Woninginstellingen openen…</p>}>
                    <LayoutForm key={state.layout.revision} current={state.layout}
                      save={Layout => void manage("layoutSave", { id: "home", version: state.layout!.revision }, { Layout })}
                      edit={(id, RoomEdit) => void manage("layoutRoomEdit", { id, version: state.layout!.revision }, { RoomEdit })}
                      restore={id => void manage("layoutRestore", { id, version: state.layout!.revision })}/>
                  </Suspense>
                </SceneBoundary>
              </Sheet>
            )}
            {sheet === "profile" && (
              <Sheet message={message} title="Beheer" close={close}>
                <p>Je bekijkt het huishouden als {state.session.Name}.</p>
                {state.layout && <button className="option" onClick={() => open("layout")}><House aria-hidden="true" />Woning indelen</button>}
                {state.garden && <SillToggle garden={state.garden} tend={tend}/>}
                <button className="option" onClick={() => open("absence")}>
                  <CalendarOff />
                  Afwezigheid
                </button>
                {state.push && (
                  <details>
                    <summary>Dagoverzicht om 08.00</summary>
                    <button onClick={() => reminder(true)}>
                      Meldingen toestaan
                    </button>
                    <button onClick={() => reminder(false)}>Intrekken</button>
                  </details>
                )}
                <button
                  className="option"
                  disabled={!!saving || !!failed || queue.length > 0}
                  onClick={() =>
                    run(async () => {
                      const actor = state.session.Actor;
                      if (remember(actor)) {
                        await Promise.all([del("state:" + actor), del(historyKey(actor))]);
                        localStorage.removeItem("active");
                        localStorage.setItem("private:" + actor, "off");
                      } else localStorage.removeItem("private:" + actor);
                      void refresh();
                    })
                  }
                >
                  <HardDrive />
                  {remember(state.session.Actor)
                    ? "Offline opslag uitschakelen"
                    : "Offline opslag inschakelen"}
                </button>
                <button className="option" onClick={() => open("templates")}>
                  <Settings2 />
                  Taaksjablonen
                </button>
                <button className="option" onClick={enterHistory}>
                  <History />
                  Historie
                </button>{" "}
                <button
                  className="option"
                  disabled={
                    !!saving ||
                    !!failed ||
                    queue.length > 0 ||
                    !state.session.CSRF
                  }
                  onClick={() => send("logout", {})}
                >
                  <LogOut />
                  Uitloggen
                </button>
              </Sheet>
            )}
            {sheet === "absence" && (
              <Sheet message={message} title="Afwezigheid" close={close}>
                <p>
                  Beide datums tellen mee. Als jullie allebei weg zijn, blijft
                  de taak zichtbaar zonder vervanger. Handmatige overnames
                  blijven staan.
                </p>
                {(state.absences || []).map((a) => (
                  <details key={a.id}>
                    <summary>
                      {a.name} · {a.start} – {a.end}
                    </summary>
                    {a.actor === state.session.Actor && a.end >= state.today ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void manage(
                            "editAbsence",
                            { id: a.id, version: 0 },
                            Object.fromEntries(new FormData(e.currentTarget)),
                          );
                        }}
                      >
                        <label>
                          Vanaf
                          <input
                            name="From"
                            type="date"
                            required
                            defaultValue={a.start}
                          />
                        </label>
                        <label>
                          Tot en met
                          <input
                            name="Through"
                            type="date"
                            required
                            min={state.today}
                            defaultValue={a.end}
                          />
                        </label>
                        <button>Periode aanpassen</button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm("Resterende afwezigheid intrekken?"))
                              void manage("cancelAbsence", {
                                id: a.id,
                                version: 0,
                              });
                          }}
                        >
                          Intrekken
                        </button>
                      </form>
                    ) : (
                      <p>
                        {a.end < state.today
                          ? "Afgelopen"
                          : "Alleen de eigenaar kan dit wijzigen."}
                      </p>
                    )}
                  </details>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void manage(
                      "absence",
                      { id: state.session.Actor, version: 0 },
                      Object.fromEntries(new FormData(e.currentTarget)),
                    );
                  }}
                >
                  <label>
                    Ik ben weg van
                    <input type="date" min={state.today} name="From" required />
                  </label>
                  <label>
                    Tot en met
                    <input
                      type="date"
                      min={state.today}
                      name="Through"
                      required
                    />
                  </label>
                  <button>Vervanging plannen</button>
                </form>
              </Sheet>
            )}
            {sheet === "templates" && (
              <Sheet message={message} title="Taaksjablonen" close={close}>
                {state.templates.map((t) => (
                  <details key={t.id + t.version}>
                    <summary>
                      {t.title} · {t.enabled ? "aan" : "uit"}
                    </summary>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void manage("edit", t, {
                          Title: f.get("title"),
                          Minutes: Number(f.get("minutes")),
                          Enabled: f.has("enabled"),
                          Load: f.get("load"),
                          Physical: f.get("physical"),
                          Room: f.get("room"),
                        });
                      }}
                    >
                      <label>
                        Naam
                        <input name="title" defaultValue={t.title} required onChange={event => previewTemplate({ id: t.id, title: event.target.value })} />
                      </label>
                      <label>
                        Minuten
                        <input
                          type="number"
                          name="minutes"
                          min="0"
                          max="1440"
                          defaultValue={t.minutes}
                          required
                        />
                      </label>
                      <label>
                        Mentale belasting{" "}
                        <select name="load" defaultValue={t.load}>
                          {["laag", "gemiddeld", "hoog"].map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Fysieke inspanning
                        <select
                          name="physical"
                          defaultValue={t.physical ?? "onbekend"}
                        >
                          {levels.map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Ruimte voor volgende beurten
                        <select name="room" defaultValue={t.room ?? "standaard"} disabled={!!t.binding}>
                          <option value="standaard">Standaardruimte</option>
                          <option value="">Algemeen</option>
                          {Object.entries(roomIDs).map(([label, id]) => (
                            <option key={id} value={id}>{label}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          name="enabled"
                          defaultChecked={!!t.enabled}
                        />
                        Actief
                      </label>
                      <button>Opslaan voor volgende beurten</button>
                    </form>
                    {!!state.physicalRooms?.length && <details>
                      <summary>Ruimte en voorwerp</summary>
                      <SceneBoundary fallback={<p role="status">Voorwerpkeuze is tijdelijk niet beschikbaar.</p>}>
                        <Suspense fallback={<p role="status">Voorwerpen openen…</p>}>
                          <TaskObjectForm rooms={state.physicalRooms} title={templateDraft?.id === t.id ? templateDraft.title : t.title}
                            template={templateDraft?.id === t.id ? undefined : t.id} saved={t.binding}
                            save={Binding => void manage("bindObject", t, {Binding})}/>
                        </Suspense>
                      </SceneBoundary>
                    </details>}

                    {!["T09", "T35", "T36"].includes(t.id) &&
                      state.plans?.some((p) => p.Task === t.id) && (
                        <Editor
                          today={state.today}
                          plans={state.plans.filter((p) => p.Task === t.id)}
                          save={(fields) => void manage("schedule", t, fields)}
                        />
                      )}
                    {!!t.enabled && !["T09", "T36"].includes(t.id) && (
                      <button onClick={() => manage("extra", t)}>
                        Extra beurt
                      </button>
                    )}
                  </details>
                ))}
              </Sheet>
            )}
            {sheet === "filter" && (
              <Sheet message={message} title="Taken filteren" close={close}>
                {["", ...names, "Samen"].map((who, i) => (
                  <button
                    className="option"
                    key={i}
                    aria-pressed={owner === who}
                    onClick={() => filter(who)}
                  >
                    {who || "Iedereen"}
                  </button>
                ))}
                <button
                  className="option"
                  aria-pressed={quick}
                  onClick={() => toggle(!quick)}
                >
                  Ik heb 15 minuten
                </button>
                <button
                  className="option"
                  aria-pressed={light}
                  onClick={() => limit(!light)}
                >
                  Lage mentale belasting
                </button>
                <p>Zorgtaken blijven altijd zichtbaar.</p>
                <button className="primary full" onClick={close}>
                  Toepassen
                </button>
              </Sheet>
            )}
            {sheet === "add" && (
              <Sheet message={message} title="Taak toevoegen" close={close}>
                {!!state.physicalRooms?.length && <details>
                  <summary>Eigen taak</summary>
                  <CustomTaskForm rooms={state.physicalRooms} save={fields=>{
                    const id=crypto.randomUUID();
                    void submitAction({Kind:"createCustomTask",ID:id,Target:id,Version:0,
                      Epoch:state.session.Epoch, ...fields}).then(saved=>{if (saved) close();});
                  }}/>
                </details>}
                {state.templates.some((t) => t.id === "T35" && t.enabled) && (
                  <button
                    className="option"
                    onClick={() => {
                      close();
                      void manage("extra", { id: "T35", version: 0 });
                    }}
                  >
                    + Waslading
                  </button>
                )}
                {state.templates
                  .filter(
                    (t) => t.enabled && !["T09", "T35", "T36"].includes(t.id),
                  )
                  .map((t) => (
                    <button
                      className="option"
                      key={t.id}
                      onClick={() => {
                        close();
                        void manage("extra", t);
                      }}
                    >
                      {t.title}
                    </button>
                  ))}
                <button className="textbtn" onClick={() => open("templates")}>
                  Taaksjablonen beheren
                </button>
              </Sheet>
            )}
            {view === "Planning" && (
              <section className="narrow">
                <Week today={state.today} day={day} set={select} />
                {day !== state.today && (
                  <>
                    <h2>{date(day)}</h2>
                    <p>Voorlopig rooster · open beurten blijven op Vandaag.</p>
                    <div className="panel rows">
                      {state.plans.flatMap((plan) => {
                        const template = state.templates.find(t => t.id === plan.Task);
                        const cloud = state.garden?.Visible ? plan.Clouds?.[day] : undefined;
                        return plan.Preview.filter(time => time.startsWith(day)).map(time => (
                          <div className="taskrow forecast" key={plan.Task + time}>
                            <Clock3 />
                            <div>{time.slice(11)} {template?.title}
                            {state.garden?.Visible && !!template?.dropsMax &&
                              <small className="dropQuote"><Droplet aria-hidden="true"/>Tot {cloud?.Maximum ?? template.dropsMax}<span className="shortDrops"> druppels</span> {cloud && <CloudChip event={cloud}/>}</small>}
                            </div>
                          </div>
                        ));
                      })}
                      {!state.plans.some((p) =>
                        p.Preview.some((x) => x.startsWith(day)),
                      ) && <p className="empty">Geen vaste momenten.</p>}
                    </div>
                  </>
                )}
              </section>
            )}
            <div
              className={view === "Vandaag" && !history ? "columns" : "narrow"}
              hidden={view !== "Vandaag" && view !== "Planning"}
            >
              <section
                className="tasks"
                hidden={view === "Planning" && day !== state.today}
              >
                {view === "Vandaag" && !history && (
                  <Now
                    budget={budget}
                    change={(v) => {
                      change(v);
                      filter("");
                      toggle(false);
                      limit(false);
                    }}
                    count={choices.length}
                  />
                )}
                {view === "Vandaag" && !history && (
                  <div className="roomEntryActions">
                    <button ref={roomEntry} type="button" className="option" aria-haspopup="dialog" onClick={() => {
                      expandRoomTasks(false);
                      open("rooms");
                    }}><House aria-hidden="true"/>Kamertaken</button>
                    {state.layout && <button ref={exploreEntry} type="button" className="option" aria-haspopup="dialog" onClick={()=>beginExplore("entry")}><Compass aria-hidden="true"/>Verken je huis</button>}
                  </div>
                )}
                {view === "Vandaag" && !history && state.garden?.Visible && (
                  <SillEntry garden={state.garden} pending={queue.length > 0 || Boolean(message)} open={() => open("sill")}/>
                )}
                {!history && !budget && (
                  <div className="heading">
                    <h2>{view === "Planning" ? "Vandaag" : "Taken"}</h2>
                    <button className="filter" onClick={() => open("filter")}>
                      <SlidersHorizontal />
                      {owner || "Iedereen"}
                      {quick ? " · 15 min" : ""}
                      {light ? " · mentaal laag" : ""}
                      <ChevronDown />
                    </button>
                    <button className="primary" onClick={() => open("add")}>
                      <Plus />
                      Taak
                    </button>
                  </div>
                )}
                {!budget && !visible.length && (
                  <p className="empty">
                    {history
                      ? state.olderHistory ? "Oudere taken kun je hieronder laden." : "Nog geen historie."
                      : quick || light
                        ? "Geen taken met deze filters."
                        : "Voor nu is alles gedaan."}
                  </p>
                )}
                <div className="panel rows">
                  {visible.map((t, i) => (
                    <Fragment key={t.id}>
                      {" "}
                      {budget && i === choices.length && !!t.care && (
                        <h2 className="careTitle">
                          Kattenzorg · altijd zichtbaar
                        </h2>
                      )}
                      <article className={history ? "past" : "taskrow"}>
                        {history ? (
                          <>
                            <b>{t.title}</b>
                            <p>
                              {t.who || "Samen"} · {t.minutes} min · {t.day}
                            </p>
                          </>
                        ) : null}
                        {["open", "review"].includes(t.status) ? (
                          <>
                            <button
                              aria-haspopup="dialog"
                              className="taskmain"
                              onClick={() => openTask(t.id)}
                            >
                              <Tile title={t.title} care={t.care} />
                              <span className="copy">
                                <strong>{t.title}</strong>
                                <span className="sub">
                                  {state.garden?.Visible && t.dropsMax ?
                                    <span className="dropQuote"><Droplet aria-hidden="true"/>Tot {t.dropsMax}<span className="shortDrops"> druppels</span>
                                      {t.dropBoost && <CloudChip event={t.dropBoost}/>}
                                    </span> : <><Clock3/>{t.minutes} min</>}
                                  {t.day === state.today && t.due <= Date.now() && t.slot.includes(":") && t.slot.length <= 12 && " · " + t.slot}
                                  {budget && state.garden?.Visible && t.dropsMax && " · " + t.minutes + " min"}
                                  {budget && " · " + (t.physical ?? "onbekend")}
                                  {t.due <= Date.now() && t.day !== state.today && " · " + date(t.day,{day:"numeric",month:"short"})}
                                </span>
                                {queue.some((a) => a.Target === t.id) && (
                                  <small>
                                    Lokaal opgeslagen · wacht op synchronisatie
                                  </small>
                                )}
                                {!!t.review && (
                                  <small>
                                    Controle nodig · stem eerst samen af
                                  </small>
                                )}
                                {t.due > Date.now() && (
                                  <small>
                                    gepland{" "}
                                    {new Date(t.due).toLocaleString("nl-NL", {
                                      timeZone: "Europe/Amsterdam", hour:"2-digit", minute:"2-digit",
                                      ...(t.day !== state.today ? {day:"numeric",month:"short"} : {}),
                                    })}
                                  </small>
                                )}
                                {!!t.care && (
                                  <small>
                                    {careHint(
                                      state.templates.find(
                                        (v) => v.id === t.template,
                                      ),
                                    )}
                                  </small>
                                )}
                              </span>
                              <span className="person">
                                <Avatar
                                  name={t.who}
                                  n={names.indexOf(t.who || "")}
                                />
                                <span>{t.who || "Samen"}</span>
                              </span>
                            </button>
                            <Circle
                              label={"Afvinken · " + t.title}
                              disabled={
                                !!saving ||
                                !!failed ||
                                queue.some((a) => a.Target === t.id)
                              }
                              click={() => finish(t)}
                            />

                          </>
                        ) : (
                          <>
                            <strong>
                              {t.status === "done" ? "✓ Klaar" : "Overgeslagen"}
                            </strong>{" "}
                            {t.child ? (
                              <details>
                                <summary>Minuten corrigeren</summary>
                                <p>
                                  De volgende stap ‘{t.child.title}’ is{" "}
                                  {t.child.status === "done"
                                    ? "afgerond"
                                    : t.child.status === "skipped"
                                      ? "overgeslagen"
                                      : "al aangemaakt"}
                                  . Die stap blijft behouden.
                                </p>
                                {t.records.map((v, i) => (
                                  <p key={i}>
                                    {v.old ? "Vervallen" : "Geldig"} · {v.name}{" "}
                                    · {v.minutes} min ·{" "}
                                    {new Date(v.at).toLocaleString("nl-NL")}
                                  </p>
                                ))}
                                <form
                                  key={t.version}
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const f = new FormData(e.currentTarget);
                                    if (
                                      confirm(
                                        "Alleen de minuten van deze stap vervangen?",
                                      )
                                    )
                                      void manage("correct", t, {
                                        Minutes: Number(f.get("me")),
                                        Other: Number(f.get("other")),
                                      });
                                  }}
                                >
                                  <p>
                                    Vul de juiste totale minuten per persoon in.
                                    Gebruik tweemaal nul om de tijd volledig te
                                    schrappen.
                                  </p>
                                  <label>
                                    Mijn minuten
                                    <input
                                      type="number"
                                      min="0"
                                      max="1440"
                                      name="me"
                                      required
                                      defaultValue={
                                        t.records.find(
                                          (v) =>
                                            !v.old &&
                                            v.actor === state.session.Actor,
                                        )?.minutes || 0
                                      }
                                    />
                                  </label>
                                  <label>
                                    Minuten van de ander
                                    <input
                                      type="number"
                                      min="0"
                                      max="1440"
                                      name="other"
                                      required
                                      defaultValue={
                                        t.records.find(
                                          (v) =>
                                            !v.old &&
                                            v.actor !== state.session.Actor,
                                        )?.minutes || 0
                                      }
                                    />
                                  </label>
                                  <button>Minuten vervangen</button>
                                </form>
                              </details>
                            ) : (
                              <button onClick={() => act(t, "undo")}>
                                Ongedaan maken
                              </button>
                            )}
                          </>
                        )}
                      </article>
                    </Fragment>
                  ))}
                </div>
                {history && state.olderHistory && (
                  <div>
                    <p role="status">{olderTasks.notice || (offlineHistory
                      ? "Offline · eerder geladen historie. Voor meer taken is verbinding nodig."
                      : olderTasks.stale ? "De stand is gewijzigd. Laad de oudere taken opnieuw." : "")}</p>
                    <button className="textbtn" aria-disabled={olderTasks.busy || offlineHistory || !olderTasks.canLoad}
                      onClick={() => { if (!offlineHistory) void olderTasks.more(); }}>
                      {olderTasks.busy ? "Oudere taken laden…" : olderTasks.canLoad ? "Oudere taken laden" : "Alle oudere taken geladen"}
                    </button>
                  </div>
                )}
                {!history && (finished.length > 0 || state.olderHistory) && (
                  <button className="textbtn" onClick={enterHistory}>
                    Afgerond en overgeslagen{!state.olderHistory && ` (${finished.length})`}
                  </button>
                )}
                <section hidden={view !== "Vandaag" || history}>
                  <details>
                    <summary>Katten · laatst bevestigd</summary>
                    <p>
                      Controleer bij twijfel samen. De andere telefoon kan nog
                      offline zijn.
                    </p>
                    {state.templates
                      .filter((t) => t.enabled && t.care)
                      .map((t) => (
                        <p key={t.id}>
                          {t.title} ·{" "}
                          {t.last
                            ? new Date(t.last).toLocaleString("nl-NL") +
                              " · " +
                              t.by
                            : "nog onbekend"}
                        </p>
                      ))}
                  </details>
                </section>
              </section>
              {view === "Vandaag" && !history && (
                <aside className="rail">
                  <section className="panel side">
                    <button
                      className="panelHead"
                      onClick={() => visit("Boodschappen")}
                    >
                      <ShoppingBasket />
                      Boodschappen{" "}
                      <span className="count">{shopping.length}</span>
                    </button>
                    {shopping.slice(0, 4).map((x) => (
                      <p key={x.id}>
                        {x.label} · {x.quantity}
                      </p>
                    ))}
                    {!shopping.length && <p>Alles in huis!</p>}
                  </section>
                  <section className="panel side">
                    <button
                      className="panelHead"
                      onClick={() => visit("Balans")}
                    >
                      <ChartNoAxesColumn />
                      Weekbalans
                    </button>
                    {state.balance.map((b) => (
                      <p key={b.name}>
                        {b.name} · {b.actual} min
                      </p>
                    ))}
                  </section>
                </aside>
              )}
            </div>
            {view === "Planning" && (
              <div className="narrow">
                <button className="textbtn" onClick={() => open("templates")}>
                  <Settings2 />
                  Taaksjablonen beheren
                </button>
              </div>
            )}
            {state.garden?.Visible && state.garden.Together && !message && !queue.length &&
              !last && !sheet && !history && view === "Vandaag" &&
              state.tasks.some(t=>t.id===takeover?.id && t.version===takeover.version+1 && t.status==="open" && t.who===state.session.Name) && (
                <div className="sillButtons">
                  <button onClick={()=>{setThanks(takeover!.id);setTakeover(undefined);visitGarden("flower");}}>Stuur een bloem</button>
                  <button onClick={()=>setTakeover(undefined)}>Later</button>
                </div>
            )}
            {sheet !== "house" && sheet !== "miniature" && sheet !== "rooms" && sheet !== "explore" && !exploringRoom && completionNotice(false)}
          </>
        )}
      </main>
      {state && <Dock mobile view={view} choose={visit} />}
    </Neighbourhood.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
