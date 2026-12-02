import type { ReactNode } from "react";

export const metadata = {
  title: "PackManage",
  description: "Review packaging artwork changes and prepare approved designer handoffs.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
