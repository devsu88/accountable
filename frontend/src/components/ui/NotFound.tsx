import { Link } from "react-router-dom";
import { EmptyState } from "./EmptyState";
import { Panel } from "./Panel";

/** For an unknown id, such as "This deal no longer exists", or an unknown URL. */
export function NotFound({ what, backTo, backLabel }: { what?: string; backTo: string; backLabel: string }) {
  return (
    <Panel>
      <EmptyState
        title={what ? `This ${what} no longer exists` : "This page doesn't exist"}
        action={<Link to={backTo}>{backLabel}</Link>}
      />
    </Panel>
  );
}
