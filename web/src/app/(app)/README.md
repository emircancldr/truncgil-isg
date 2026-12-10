Route groups `(isg)`, `(unit)`, `(analytics)` and `(admin)` only group screens by role in the file
tree; they do not change URLs. Access is decided per screen by `src/features/navigation/menu.ts`
(sidebar and `src/proxy.ts`) and, for the data, by the API.
