"use client";
import { useWorkspace } from "../../hooks/useWorkspace";
import { analyze } from "../../lib/analysis-service";
import { prepareArtwork } from "../../lib/artwork-service";
import { exportDesignerPackage } from "../../lib/export-service";
import type { WorkspaceServices } from "../../lib/frontend";
import { PackManageFrontend } from "../PackManageFrontend";

const services: WorkspaceServices = {
  processArtwork: prepareArtwork,
  analyze,
  exportPackage: exportDesignerPackage,
};
export default function PackManageApp() {
  const workspace = useWorkspace(services);
  return <PackManageFrontend {...workspace} />;
}
