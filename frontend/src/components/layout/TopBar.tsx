import { Plus } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useForms } from "../forms/FormsProvider";
import { Button } from "../ui/Button";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./TopBar.module.css";

const SECTIONS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/organizations", label: "Organizations" },
  { to: "/contacts", label: "Contacts" },
  { to: "/deals", label: "Deals" },
  { to: "/pipeline", label: "Pipeline" },
];

export function TopBar() {
  const forms = useForms();
  return (
    <header className={styles.bar}>
      <Link to="/" className={styles.brand} aria-label="Accountable home">
        <span className={styles.mark} aria-hidden>
          <i />
        </span>
        Accountable
      </Link>
      <nav className={styles.nav} aria-label="Sections">
        {SECTIONS.map((s) => (
          <NavLink key={s.to} to={s.to} end={s.end} className={styles.tab}>
            {s.label}
          </NavLink>
        ))}
      </nav>
      <div className={styles.end}>
        <ThemeToggle />
        <Button onClick={() => forms.add("deal")}>
          <Plus size={16} aria-hidden />
          Add deal
        </Button>
      </div>
    </header>
  );
}
