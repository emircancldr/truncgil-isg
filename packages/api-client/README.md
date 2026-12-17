# @isg/api-client

API functions, TanStack Query hooks and Zod schemas generated with orval from the frozen
contract `docs/api/openapi.yaml`. Used by `web/` and, from day 18, `mobile/`.

```bash
pnpm generate        # from the repository root, after docs/api/openapi.yaml changes
```

- `@isg/api-client`: `useGetMe()`, `getMe()`, the model types, `ApiError` and `configureApiClient`.
- `@isg/api-client/zod`: request and response schemas, for form validation.
- `@isg/api-client/report`: hand-written rules of the report form that both apps share: report types,
  photo and video limits, and the checks on the site map.

Calls go to `/api/bff` instead of `/api/v1` by default: the web app's BFF adds the access token
from its httpOnly cookie. `src/generated/` is generated; do not edit it by hand.
