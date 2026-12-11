import { Session } from './Session';

const rows: [string, number][][] = [
  [['esc', 1.5], ['F1', 1], ['F2', 1], ['F3', 1], ['F4', 1], ['F5', 1], ['F6', 1], ['F7', 1], ['F8', 1], ['F9', 1], ['F10', 1], ['F11', 1], ['F12', 1], ['', 1]],
  [['`', 1], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1], ['-', 1], ['=', 1], ['delete', 1.5]],
  [['tab', 1.5], ['Q', 1], ['W', 1], ['E', 1], ['R', 1], ['T', 1], ['Y', 1], ['U', 1], ['I', 1], ['O', 1], ['P', 1], ['[', 1], [']', 1], ['\\', 1]],
  [['caps', 1.8], ['A', 1], ['S', 1], ['D', 1], ['F', 1], ['G', 1], ['H', 1], ['J', 1], ['K', 1], ['L', 1], [';', 1], ["'", 1], ['return', 1.7]],
  [['shift', 2.3], ['Z', 1], ['X', 1], ['C', 1], ['V', 1], ['B', 1], ['N', 1], ['M', 1], [',', 1], ['.', 1], ['/', 1], ['shift', 2.3]],
  [['fn', 1], ['ctrl', 1], ['opt', 1], ['cmd', 1.25], ['', 5.2], ['cmd', 1.25], ['opt', 1], ['', 3.1]],
];

/** A notebook drawn in CSS. Its lid opens with --open (0 to 1), set by the hero scroll. */
export function Laptop() {
  return (
    <div className="laptop">
      <figure className="lid">
        <div className="lid-face">
          <div className="lid-notch" aria-hidden="true" />
          <div className="screen">
            <Session />
          </div>
        </div>
        <figcaption className="sr-only">Sample session in an example repository. Output is abridged.</figcaption>
      </figure>
      <div className="lid-edge" aria-hidden="true" />
      <div className="base" aria-hidden="true">
        <div className="hinge" />
        <div className="deck">
          <div className="grille" />
          <div className="keyboard">
            {rows.map((row, r) => (
              <div className={`key-row${r === 0 ? ' is-fn' : ''}`} key={r}>
                {row.map(([label, grow], k) => <span className="key" style={{ flexGrow: grow }} key={k}>{label}</span>)}
              </div>
            ))}
          </div>
          <div className="grille" />
        </div>
        <div className="trackpad" />
      </div>
    </div>
  );
}
