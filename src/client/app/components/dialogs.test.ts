import store from "@/client/app/store";
import { VueWrapper, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Dialogs, { DialogsState, DialogsStoreState } from "./dialogs.vue";

describe("Dialogs component", () => {
	let dialogs: VueWrapper;
	let dialogsState: DialogsState;
	let host: HTMLDivElement;

	beforeEach(() => {
		host = document.body.appendChild(document.createElement("div"));
		dialogs = mount(Dialogs, { attachTo: host, global: { plugins: [store] } });
		dialogsState = (dialogs.vm.$store.state as unknown as DialogsStoreState).dialogs;
	});

	afterEach(() => {
		dialogs.unmount();
		host.remove();
	});

	it("registers the dialogs vuex store module", () => {
		expect(store.hasModule("dialogs")).toBe(true);
	});

	it("sets dialog props on alert action dispatch", async () => {
		await store.dispatch("alert", { text: "alert" });
		expect(dialogsState.dialogText).toBe("alert");
	});

	it("sets dialog props on confirm action dispatch", async () => {
		await store.dispatch("confirm", { id: "id", text: "confirm" });
		expect(dialogsState.responseId).toBe("id");
		expect(dialogsState.dialogText).toBe("confirm");
	});

	it.each(["alert", "confirm"])("restores focus after closing %s", async (action) => {
		const opener = host.appendChild(document.createElement("button"));
		opener.focus();
		await store.dispatch(action, { id: "id", text: "message" });

		const dialog = dialogs.vm.$refs[action] as HTMLDialogElement;
		dialog.querySelector("button")!.focus();
		dialog.close();
		expect(document.activeElement).toBe(opener);
	});

	it("preserves focus moved elsewhere before the close event", async () => {
		const opener = host.appendChild(document.createElement("button"));
		const next = host.appendChild(document.createElement("input"));
		opener.focus();
		await store.dispatch("alert", { text: "message" });
		next.focus();
		(dialogs.vm.$refs.alert as HTMLDialogElement).dispatchEvent(new Event("close"));
		expect(document.activeElement).toBe(next);
	});

	it("restores focus when it falls back to the document body", async () => {
		const opener = host.appendChild(document.createElement("button"));
		opener.focus();
		await store.dispatch("alert", { text: "message" });
		opener.blur();
		(dialogs.vm.$refs.alert as HTMLDialogElement).close();
		expect(document.activeElement).toBe(opener);
	});

	it("dispatches close action when dialog is closed", async () => {
		const dialog = dialogs.vm.$refs.confirm as HTMLDialogElement;
		let closed = false;

		store.subscribeAction((o) => {
			if (o.type == "close") {
				closed = true;
			}
		});

		dialog.dispatchEvent(new Event("close"));

		expect(closed).toBe(true);
	});

	it("dispatches confirmed action when OK is clicked", async () => {
		const dialog = dialogs.vm.$refs.confirm as HTMLDialogElement;
		const ok = dialog.querySelector("button[value='OK']")!;
		let confirmed = false;

		store.subscribeAction((o) => {
			if (o.type == "confirmed") {
				confirmed = true;
			}
		});

		ok.dispatchEvent(new Event("click"));

		expect(confirmed).toBe(true);
	});
});
