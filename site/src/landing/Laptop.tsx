import { Session } from './Session';

const rows: [string, number][][] = [
  [['esc', 1.5], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1]],
  [['`', 1], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1], ['-', 1], ['=', 1], ['', 1.5]],
  [['', 1.5], ['Q', 1], ['W', 1], ['E', 1], ['R', 1], ['T', 1], ['Y', 1], ['U', 1], ['I', 1], ['O', 1], ['P', 1], ['[', 1], [']', 1], ['\\', 1]],
  [['', 1.8], ['A', 1], ['S', 1], ['D', 1], ['F', 1], ['G', 1], ['H', 1], ['J', 1], ['K', 1], ['L', 1], [';', 1], ["'", 1], ['', 1.7]],
  [['', 2.3], ['Z', 1], ['X', 1], ['C', 1], ['V', 1], ['B', 1], ['N', 1], ['M', 1], [',', 1], ['.', 1], ['/', 1], ['', 2.3]],
  [['fn', 1], ['', 1], ['', 1], ['', 1.25], ['', 5.2], ['', 1.25], ['', 1], ['', 3.1]],
];

/**
 * A notebook built in CSS 3D. The stage's --p (0 closed, seen from above; 1 open, seen from
 * the front) drives the camera, the hinge and the lid. --tx and --ty tilt it towards the pointer
 * near the end of the reveal.
 */
export function Laptop() {
  return (
    <div className="nb-stage">
      <div className="nb-scene">
        <div className="nb-device">
          <figure className="nb-lid">
            <div className="nb-lid-top" aria-hidden="true" />
            <div className="nb-display">
              <div className="nb-content"><Session /></div>
              <div className="nb-screen-off" aria-hidden="true" />
              <div className="nb-glare" aria-hidden="true" />
            </div>
            <div className="nb-notch" aria-hidden="true"><i /></div>
            <div className="nb-glow" aria-hidden="true" />
            <figcaption className="sr-only">Sample session in an example repository. Output is abridged.</figcaption>
          </figure>
          <div className="nb-base" aria-hidden="true">
            <div className="nb-deck">
              <div className="nb-grille" />
              <div className="nb-keyboard">
                {rows.map((row, r) => (
                  <div className={`nb-row${r === 0 ? ' is-fn' : ''}`} key={r}>
                    {row.map(([label, grow], k) => <span className="nb-key" style={{ flexGrow: grow }} key={k}>{label}</span>)}
                  </div>
                ))}
              </div>
              <div className="nb-grille" />
            </div>
            <div className="nb-trackpad" />
            <div className="nb-deck-shade" />
            <div className="nb-front"><i /></div>
          </div>
        </div>
      </div>
      <div className="nb-shadow" aria-hidden="true" />
    </div>
  );
}
