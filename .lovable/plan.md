
The codebase already follows the list/detail split: `usePDIList` (central read + single realtime channel) and `usePDIMutations` (stateless writes). Let me verify there are no leftover `usePDI` instances creating duplicate subscriptions.
