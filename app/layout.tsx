import type { ReactNode } from "react";

export const metadata = { title: "PackManage — S1 feasibility" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
