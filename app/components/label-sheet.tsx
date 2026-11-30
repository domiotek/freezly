/**
 * A4 sticker sheets for a home printer on plain paper: 3 × 8 labels inside a
 * 10 mm margin, sized in mm (see app.css "label sheets"). Used both for the
 * scaled on-screen preview and for printing.
 */
export type Label = { id: string; sizeName: string; qrSvg: string };

const PER_SHEET = 24;

export function LabelSheets({ sheets }: { sheets: Label[][] }) {
  return (
    <div className="label-sheets">
      {sheets.map((labels, i) => (
        <div className="label-page" key={i} aria-label={`Arkusz ${i + 1}`}>
          {Array.from({ length: PER_SHEET }, (_, j) => {
            const label = labels[j];
            if (!label) return <div className="label blank" key={j} />;
            return (
              <div className="label" key={label.id}>
                {/* Server-rendered SVG from labels.server.ts: built from a QR matrix, no user text. */}
                <div className="label-qr" dangerouslySetInnerHTML={{ __html: label.qrSvg }} />
                <div className="label-text">
                  <b>{label.id}</b>
                  <small>{label.sizeName}</small>
                  <small>freezly</small>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
