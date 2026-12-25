// Opens a work order and assigns it to the technician, so each run has a task of its own.
// Runs inside Maestro; needs the API with the demo data.
/* global API_URL, PASSWORD, http, json, output */
const api = `${API_URL}/api/v1`;

function call(method, path, token, body, headers) {
  const response = http.request(api + path, {
    method: method,
    headers: Object.assign(
      { "Content-Type": "application/json" },
      token ? { Authorization: `Bearer ${token}` } : {},
      headers,
    ),
    body: body ? JSON.stringify(body) : method === "GET" ? undefined : "{}",
  });
  if (!response.ok) {
    throw new Error(`${method} ${path}: ${response.status} ${response.body}`);
  }
  return json(response.body);
}

const signIn = (login) =>
  call("POST", "/auth/login", null, { login: login, password: PASSWORD }).accessToken;
const uuid = () =>
  "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  );
const ifMatch = (version) => ({ "If-Match": `"${version}"` });

const technician = call("GET", "/me", signIn("personel.elk1"));
const specialist = signIn("isg1");
const title = `Maestro ${Date.now().toString(36)}`;

const report = call(
  "POST",
  "/reports",
  specialist,
  {
    type: "NEAR_MISS",
    description: title,
    // A point inside the Electrical Engineering building of the demo campus.
    position: { type: "Point", coordinates: [37.31225, 37.0374] },
    source: "IOS",
  },
  { "Idempotency-Key": uuid() },
);
const review = call(
  "POST",
  `/reports/${report.id}/review`,
  specialist,
  null,
  ifMatch(report.version),
);
const converted = call(
  "POST",
  `/reports/${report.id}/convert`,
  specialist,
  { title: title, unitId: technician.units[0].unitId, priority: "P3" },
  ifMatch(review.report.version),
);

const manager = signIn("sorumlu.elk");
const order = call("GET", `/work-orders/${converted.workOrder.id}`, manager);
call(
  "POST",
  `/work-orders/${order.id}/assign`,
  manager,
  { assigneeId: technician.id },
  ifMatch(order.version),
);

output.woNo = converted.workOrder.woNo;
output.title = title;
