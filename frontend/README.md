# PackManage frontend

Approved dark and silver design converted to React and TypeScript.
Copy this entire frontend directory into the PackManage repository root.

The four screens are implemented in components/landing, create, review and package.
PackManageFrontend accepts the existing FrontendProps. The optional integration
entry point mounts the existing useWorkspace controller once with real services.

Replace app/page.tsx with:

```tsx
export { default } from "../frontend/integration/PackManageApp";
```

Run npm ci, npm run check and npm run build from the repository root.
Read CODEX_INTEGRATION.md before integrating.

reference/approved-index.html preserves the approved standalone design, including
its synthetic validation inputs. It is a reference artifact and has no imports
into production components. The production entry point calls the real analysis
service and the real PDF exporter.

No additional dependencies are required.
