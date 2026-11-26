import { Outlet, ScrollRestoration } from "react-router-dom";
import { FormsProvider } from "../forms/FormsProvider";
import { TopBar } from "./TopBar";
import styles from "./AppShell.module.css";

export function AppShell() {
  return (
    <FormsProvider>
      <div className={styles.shell}>
        <TopBar />
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </FormsProvider>
  );
}
