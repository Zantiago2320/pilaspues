import { requireRole } from "../auth.js";
import { setupShell } from "../ui.js";

const session = requireRole("ADMIN");
if (session) {
  setupShell(session);
}
