import { RuleTester } from "oxlint/plugins-dev";

import { noHardcodedStylesRule } from "./no-hardcoded-styles.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const rawColor = { messageId: "rawColor" };
const paletteColor = { messageId: "paletteColor" };

tester.run("niwoerner/no-hardcoded-styles", noHardcodedStylesRule, {
	valid: [
		`<div className="bg-muted text-muted-foreground ring-ring/30 shadow-frame rounded-frame max-w-[500px] data-[state=open]:bg-accent" />`,
		`<div className="hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] rounded-[min(var(--radius-md),10px)] rounded-[inherit]" />`,
		`const url = "https://example.com/#a1b2c3"; <p title="Color rgb(0 0 0)">{url}</p>;`,
		`const label = "text-white";`,
	],
	invalid: [
		{
			name: "hex in arbitrary value",
			code: `<div className="from-[#f3f1ed]" />`,
			errors: [rawColor],
		},
		{
			name: "color function after underscore",
			code: `<div className="bg-[0_0_rgb(90_45_5/0.45)]" />`,
			errors: [rawColor],
		},
		{
			name: "hex beside a token",
			code: `<div className="bg-[color-mix(in_oklch,var(--muted),#fff_5%)]" />`,
			errors: [rawColor],
		},
		{
			name: "palette behind variants",
			code: `<div className="md:hover:bg-orange-500/50 ring-white/60" />`,
			errors: [paletteColor, paletteColor],
		},
		{
			name: "arbitrary shadow with a token color, and arbitrary radius",
			code: `<div className="shadow-[0_1px_2px_var(--border)] rounded-t-[1.4rem]" />`,
			errors: [{ messageId: "arbitraryShadow" }, { messageId: "arbitraryRadius" }],
		},
		{
			name: "class helpers and template literals",
			code: "const a = 1; cn(`p-2 ${a} text-black`); cva('bg-red-500', {}); clsx('!text-zinc-900'); twMerge('border-x-white');",
			errors: [paletteColor, paletteColor, paletteColor, paletteColor],
		},
	],
});
