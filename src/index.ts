import { app } from "./app";
import { log } from "../lib/log";

const PORT = 3000;

app.listen(PORT);

log.out(`Lilypad API is running at ${app.server?.hostname}:${PORT}`, "core");
