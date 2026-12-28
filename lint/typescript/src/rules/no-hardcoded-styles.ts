import { defineRule, type ESTree } from "@oxlint/plugins";

// Utilities that take a color, as in `bg-red-500`, `text-white` or `from-[#fff]`.
const COLOR_UTILITY =
	"(?:bg|text|border(?:-[xytrblse])?|ring|ring-offset|outline|fill|stroke|from|via|to|shadow|inset-shadow|inset-ring|decoration|divide|placeholder|caret|accent)";
const PALETTE =
	"(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|white|black)";
const PALETTE_CLASS = new RegExp(`^-?${COLOR_UTILITY}-${PALETTE}(?:-\\d{2,3})?(?:/\\S+)?$`);
// Tailwind writes spaces as `_`, a word character, so these avoid `\b`.
const HEX_COLOR = /#[0-9a-f]{3,8}(?![0-9a-f])/i;
const RAW_COLOR = /(?:^|[^a-z0-9-])(?:rgba?|hsla?|oklch|oklab|lab|lch|color-mix)\(/i;
const ARBITRARY_SHADOW = /^(?:inset-)?shadow-\[/;
const ARBITRARY_RADIUS = /^rounded(?:-[a-z]+)?-\[/;

// Calls whose string arguments are class lists.
const CLASS_HELPERS = new Set(["cn", "cva", "clsx", "twMerge"]);

/** Strips variants such as `md:` or `data-[state=open]:` from a class, keeping brackets intact. */
function utilityOf(className: string) {
	let depth = 0;
	let start = 0;
	for (let index = 0; index < className.length; index++) {
		const char = className[index];
		if (char === "[" || char === "(") depth++;
		else if (char === "]" || char === ")") depth--;
		else if (char === ":" && depth === 0) start = index + 1;
	}
	return className.slice(start).replace(/^!/, "");
}

/** True when the string sits in a `className` attribute or a class helper call. */
function isClassString(node: ESTree.Node) {
	for (let current = node.parent; current; current = current.parent) {
		if (current.type === "JSXAttribute") {
			return current.name.type === "JSXIdentifier" && current.name.name === "className";
		}
		if (
			current.type === "CallExpression" &&
			current.callee.type === "Identifier" &&
			CLASS_HELPERS.has(current.callee.name)
		) {
			return true;
		}
		if (current.type === "JSXElement" || current.type === "Program") return false;
	}
	return false;
}

/** Keep colors, shadows and radii in class strings on the theme's tokens. */
export const noHardcodedStylesRule = defineRule({
	meta: {
		type: "problem",
		docs: { description: "Disallow hard-coded colors, shadows and radii in class strings." },
		messages: {
			rawColor: "`{{className}}` hard-codes a color. Use a theme color token.",
			paletteColor:
				"`{{className}}` uses Tailwind's palette. Use a theme token such as bg-muted or text-muted-foreground.",
			arbitraryShadow: "`{{className}}` invents a shadow. Add a --shadow-* theme token.",
			arbitraryRadius:
				"`{{className}}` invents a radius. Use the rounded-* scale or a --radius-* token.",
		},
	},
	create(context) {
		function check(node: ESTree.Node, value: string) {
			for (const className of value.split(/\s+/)) {
				if (!className) continue;
				const utility = utilityOf(className);
				// A color or radius built from tokens, such as `color-mix(…var(--muted)…)`, follows the theme.
				const fromTokens = /var\(--/.test(utility) || utility.endsWith("[inherit]");
				let messageId: "rawColor" | "paletteColor" | "arbitraryShadow" | "arbitraryRadius";
				if (HEX_COLOR.test(className) || (RAW_COLOR.test(className) && !fromTokens)) {
					messageId = "rawColor";
				} else if (PALETTE_CLASS.test(utility)) messageId = "paletteColor";
				// A shadow's offsets and blur are design values too, even when its color is a token.
				else if (ARBITRARY_SHADOW.test(utility)) messageId = "arbitraryShadow";
				else if (ARBITRARY_RADIUS.test(utility) && !fromTokens) messageId = "arbitraryRadius";
				else continue;
				context.report({ node, messageId, data: { className } });
			}
		}

		return {
			Literal(node) {
				if (typeof node.value === "string" && isClassString(node)) check(node, node.value);
			},
			TemplateElement(node) {
				if (isClassString(node)) check(node, node.value.cooked ?? "");
			},
		};
	},
});
