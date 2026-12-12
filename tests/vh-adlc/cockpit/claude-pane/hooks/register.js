const paneId = "cockpit-pane-probe";

export function register(on) {
  on("session.start", async ($, event, next) => {
    await $.command.register({
      name: paneId,
      description: "Open the read-only Session Cockpit qualification pane",
    });
    return next(event);
  });

  on("command.run", { command: paneId }, async ($) => {
    await $.ui.open({ id: paneId, title: "Session Cockpit probe", closeOnEscape: true });
    return {};
  });

  on("ui.render", { component: "Pane" }, async ($, event, next) => {
    if (event.requestId !== paneId) return next(event);
    const { Text } = $.ui.resolve(event);
    const id = await $.session.id();
    return Text({ children: [`Session ID ${id || "unavailable"}`] });
  });
}
