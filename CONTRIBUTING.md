# Contributing

This is a design reference about products that change quickly. Contributions are welcome, with one
standing caveat: **nothing here should claim more certainty than the evidence supports.**

## Especially useful

- **Dated corrections.** A product was renamed, a capability reached general availability, a
  limit changed, a feature was retired. Say what changed, when you checked, and link the public
  source. Use the "Correction" issue template.
- **Patterns from real delivery.** A pattern that held up, or one that failed, described without
  identifying the customer. Use the "Pattern proposal" issue template.
- **Trade-offs I missed.** If a pattern has a cost that is not written down, say so.
- **Better diagrams.** Clearer is better than bigger.

## The rule that matters most

**No customer names, customer data, or anything that identifies a real organisation or person.**
Use the standard fictional names: Contoso, Fabrikam, Northwind Traders, Tailspin Toys, Litware,
Adventure Works, Wide World Importers, Proseware, Woodgrove Bank, Relecloud.

No tenant ids, subscription ids, internal URLs, email addresses, keys or connection strings. The
checks in CI look for some of these. They will not catch everything, so please check yourself.

## Pull requests

1. One concern per PR. Run `npm test` (Node 20+, no install needed) before opening it.
2. Every pattern in `docs/patterns/` keeps the headings **Problem**, **Forces**, **Solution**,
   **Microsoft implementation options**, **Trade-offs** and **Used in**. The checks enforce the four
   that matter most.
3. Mermaid diagrams must render on GitHub. Quote node labels that contain punctuation, use `<br/>`
   for line breaks, and preview before pushing.
4. Update the "Last reviewed" line on any document you materially change.
5. Describe capabilities, not exact settings, prices or limits, unless you can cite a current public
   source. If something is in preview, say "preview at the time of writing".
6. If you link a sibling repo for "Used in", make sure it actually implements the pattern. If it
   does not, say "described here as a design".

## A note on scope

This repo does not certify anything as secure or compliant, and it is not official Microsoft
guidance. Contributions should keep it that way, and keep saying so.

## Code of conduct

Be constructive and assume good faith.
