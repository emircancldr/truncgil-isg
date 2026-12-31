// What the people of a plant do in the web panel and the mobile app: the same requests, filters
// and page sizes as the clients, with time to read in between.
import { sleep } from "k6";
import { uuidv4 } from "./random.js";
import { get, getAll, post, upload } from "./api.js";

const PAGE = 20;
const photo = open("./photo.jpg", "b");

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const read = () => sleep(3 + Math.random() * 5);
const daysAgo = (days) => {
  // Clients ask from the start of a day, so many people send the same period.
  const start = new Date(Date.now() - days * 86_400_000);
  start.setUTCHours(0, 0, 0, 0);
  return start.toISOString();
};

const unread = ["notifications: unread count", "/me/notifications/unread-count"];

/** Opens one entry of a list with its comments and timeline. */
function openEntry(session, kind, path, page) {
  const entry = page?.content?.length ? pick(page.content) : null;
  if (!entry) return;
  read();
  getAll(session, [
    [`${kind}: detail`, `${path}/${entry.id}`],
    [`${kind}: comments`, `${path}/${entry.id}/comments`],
    [`${kind}: timeline`, `${path}/${entry.id}/timeline`],
  ]);
}

export function employee({ session }) {
  const [, mine] = getAll(session, [unread, ["reports: own list", "/me/reports", { size: PAGE }]]);
  openEntry(session, "report", "/reports", mine);
  read();
  get(session, "notifications: list", "/me/notifications", { limit: PAGE });
  read();
}

export function technician({ session }) {
  const me = get(session, "me", "/me");
  const [, tasks] = getAll(session, [
    unread,
    [
      "work orders: list",
      "/work-orders",
      {
        status: ["ASSIGNED", "IN_PROGRESS", "ON_HOLD"],
        assigneeId: me?.id,
        sort: "resolutionDueAt,asc",
        size: PAGE,
      },
    ],
  ]);
  openEntry(session, "work order", "/work-orders", tasks);
  read();
}

export function manager({ session }) {
  const [, , work] = getAll(session, [
    unread,
    ["work orders: teams", "/work-orders/teams"],
    [
      "work orders: list",
      "/work-orders",
      {
        status: ["OPEN", "RETURNED"],
        sort: "responseDueAt,asc",
        size: PAGE,
      },
    ],
  ]);
  openEntry(session, "work order", "/work-orders", work);
  read();
  get(session, "map: work orders", "/map/work-orders");
  read();
}

export function specialist({ session }) {
  const [, queue] = getAll(session, [
    unread,
    [
      "reports: queue",
      "/reports",
      {
        status: ["SUBMITTED", "UNDER_REVIEW"],
        sort: "createdAt,asc",
        size: PAGE,
      },
    ],
  ]);
  openEntry(session, "report", "/reports", queue);
  read();
  // Every report, newest first, and now and then a page further back.
  get(session, "reports: all", "/reports", {
    sort: "createdAt,desc",
    size: PAGE,
    page: Math.random() < 0.8 ? 0 : pick([1, 2, 3, 10, 50]),
  });
  read();
  get(session, "reports: search", "/reports", {
    q: pick(["kablo", "forklift", "yangın", "zemin", "koruyucu"]),
    sort: "createdAt,desc",
    size: PAGE,
  });
  read();
  const waiting = get(session, "work orders: list", "/work-orders", {
    status: "RESOLVED",
    sort: "resolutionDueAt,asc",
    size: PAGE,
  });
  openEntry(session, "work order", "/work-orders", waiting);
  read();
}

export function executive({ session }) {
  const days = pick([30, 30, 90, 365]);
  const from = daysAgo(days);
  getAll(session, [
    unread,
    ["dashboard: summary", "/dashboard/summary", { from }],
    ["dashboard: trends", "/dashboard/trends", { from, interval: days > 90 ? "WEEK" : "DAY" }],
  ]);
  read();
  get(session, "map: work orders", "/map/work-orders");
  read();
}

/** Sends a report with two photos: signed address, upload, check, submit. */
export function reporter({ session, place }) {
  const attachmentIds = [];
  for (let i = 0; i < 2; i += 1) {
    const ticket = post(session, "photo: signed address", "/attachments/upload-url", {
      purpose: "REPORT",
      contentType: "image/jpeg",
      sizeBytes: photo.byteLength,
    });
    if (!ticket || !upload(ticket, photo)) return read();
    const checked = post(session, "photo: check", `/attachments/${ticket.attachmentId}/complete`);
    if (!checked) return read();
    attachmentIds.push(ticket.attachmentId);
  }
  post(
    session,
    "report: submit",
    "/reports",
    {
      type: "UNSAFE_CONDITION",
      description: "Yük testi bildirimi: geçiş yolunda açıkta kablo var.",
      source: "ANDROID",
      attachmentIds,
      ...place,
    },
    { "Idempotency-Key": uuidv4() },
  );
  read();
}
