import { RuleTester } from "oxlint/plugins-dev";

import { noCopyExclamationOrDashRule } from "./no-copy-exclamation-or-dash.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const exclamation = { messageId: "exclamation" };
const dash = { messageId: "dash" };

tester.run("niwoerner/no-copy-exclamation-or-dash", noCopyExclamationOrDashRule, {
	valid: [
		`<p>{!open && "E-mail"}</p>;`,
		`<p>Pages 1-3</p>;`,
		`<a href="/a!b" data-note="Go!">Settings</a>;`,
		`const message = "Saved!";`,
	],
	invalid: [
		{
			name: "exclamation in JSX text",
			code: "<p>Welcome!</p>;",
			errors: [exclamation],
		},
		{
			name: "en and em dashes in text and attributes",
			code: `<><p>Station – today</p><img alt="Logo — Acme" /></>;`,
			errors: [dash, dash],
		},
		{
			name: "readable attributes",
			code: `<input placeholder="Search!" aria-label="Close — dialog" />;`,
			errors: [exclamation, dash],
		},
	],
});
