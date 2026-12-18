import React from "react";

/**
 * Student ID cards printed ten to an A4 portrait page.
 *
 * Each card is the CR80 size (85.6 x 54 mm, a bank card) in a grid of two
 * columns and five rows, centred on the page with a small gap between cards.
 * A thin dashed line around every card marks where to cut. On screen the pages
 * are shown as white A4 sheets, as SlipSheet shows the fee slips.
 *
 * This is its own sheet on purpose: SlipSheet's quarter-page slots and its
 * shrink-to-fit would change a card's size, and a card must stay exact.
 *
 * `children` is a list of cards; give each a key.
 */
const PER_PAGE = 10;

const IdCardSheet = ({ children, className = "" }) => {
  const cards = React.Children.toArray(children);
  const pages = [];
  for (let i = 0; i < cards.length; i += PER_PAGE) pages.push(cards.slice(i, i + PER_PAGE));

  return (
    <div className={`id-card-sheet ${className}`}>
      <style>{ID_CARD_STYLES}</style>
      {pages.map((page, p) => (
        <section className="id-card-page" key={p} aria-label={`Page ${p + 1} of ${pages.length}`}>
          {page.map((card, i) => (
            <div className="id-card-cell" key={card.key ?? i}>
              {card}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
};

/* 2 x 85.6 + 6 = 177.2 mm wide, 5 x 54 + 4 x 3 = 282 mm tall: 7.5 mm clear
   at the top and bottom of the page, 16.4 mm at the sides. */
const ID_CARD_STYLES = `
.id-card-sheet { overflow-x: auto; }
.id-card-page {
  box-sizing: border-box;
  width: 210mm;
  height: 297mm;
  margin: 0 auto 16px;
  display: grid;
  grid-template-columns: repeat(2, 85.6mm);
  grid-template-rows: repeat(5, 54mm);
  column-gap: 6mm;
  row-gap: 3mm;
  justify-content: center;
  align-content: center;
  background: #fff;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.15);
  color: #0f172a;
}
.id-card-cell {
  width: 85.6mm;
  height: 54mm;
  /* the cut line: drawn outside the card, so the card keeps its size */
  outline: 0.2mm dashed #94a3b8;
}
@media print {
  @page { size: A4 portrait; margin: 0; }
  .id-card-sheet { overflow: visible; }
  .id-card-page { margin: 0; box-shadow: none; break-after: page; page-break-after: always; }
  .id-card-page:last-child { break-after: auto; page-break-after: auto; }
}
`;

export default IdCardSheet;
