import { defineRule, type ESTree } from "@oxlint/plugins";

// Attributes that people read or hear.
const COPY_ATTRIBUTES = new Set([
	"title",
	"placeholder",
	"alt",
	"label",
	"description",
	"aria-label",
	"aria-description",
	"aria-valuetext",
]);

/** Keep UI copy calm: no exclamation marks, no en or em dashes. */
export const noCopyExclamationOrDashRule = defineRule({
	meta: {
		type: "suggestion",
		docs: { description: "Disallow exclamation marks and en/em dashes in UI copy." },
		messages: {
			exclamation: "UI copy has no exclamation marks. End the sentence with a period.",
			dash: "UI copy has no dashes. Split the sentence or use a comma.",
		},
	},
	create(context) {
		function check(node: ESTree.Node, text: string) {
			if (text.includes("!")) context.report({ node, messageId: "exclamation" });
			if (/[–—]/.test(text)) context.report({ node, messageId: "dash" });
		}

		return {
			JSXText(node) {
				check(node, node.value);
			},
			JSXAttribute(node) {
				if (
					node.name.type === "JSXIdentifier" &&
					COPY_ATTRIBUTES.has(node.name.name) &&
					node.value?.type === "Literal"
				) {
					check(node.value, String(node.value.value));
				}
			},
		};
	},
});
