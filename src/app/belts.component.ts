import { Component, ElementRef, effect, input, viewChildren } from '@angular/core';

const DEPTH = 24;

/** A parcel on the belt: the front face is w by h, the other faces are worked out from it. */
function parcel(w: number, h: number, color: string, mark: 'tape' | 'label' | 'band') {
  return {
    w, h, color, mark,
    width: w + DEPTH,
    height: h + DEPTH,
    top: `0,${DEPTH} ${DEPTH},0 ${w + DEPTH},0 ${w},${DEPTH}`,
    side: `${w},${DEPTH} ${w + DEPTH},0 ${w + DEPTH},${h} ${w},${h + DEPTH}`,
    tapeTop: `${w / 2 - 10},${DEPTH} ${w / 2 - 10 + DEPTH},0 ${w / 2 + 10 + DEPTH},0 ${w / 2 + 10},${DEPTH}`,
  };
}

const YELLOW = '#ffc71f', PINK = '#ff5c97', TEAL = '#12cdb0', ORANGE = '#ff7e33', SKY = '#4cc2ff', CREAM = '#fff1d6';

const LANES = [
  { belt: TEAL, seconds: 70, reverse: false, parcels: [
    parcel(120, 84, YELLOW, 'tape'), parcel(74, 62, PINK, 'label'), parcel(150, 60, ORANGE, 'band'), parcel(92, 108, SKY, 'label'),
    parcel(64, 50, CREAM, 'tape'), parcel(132, 96, PINK, 'tape'), parcel(84, 70, YELLOW, 'band'), parcel(110, 56, SKY, 'tape') ] },
  { belt: YELLOW, seconds: 90, reverse: true, parcels: [
    parcel(96, 96, PINK, 'label'), parcel(144, 70, SKY, 'tape'), parcel(70, 54, CREAM, 'label'), parcel(112, 112, TEAL, 'tape'),
    parcel(80, 60, ORANGE, 'band'), parcel(150, 82, PINK, 'band'), parcel(66, 90, SKY, 'label'), parcel(104, 64, ORANGE, 'tape') ] },
  { belt: PINK, seconds: 60, reverse: false, parcels: [
    parcel(140, 76, SKY, 'label'), parcel(78, 100, YELLOW, 'tape'), parcel(100, 58, TEAL, 'band'), parcel(66, 66, ORANGE, 'label'),
    parcel(128, 104, CREAM, 'tape'), parcel(88, 60, YELLOW, 'label'), parcel(150, 68, TEAL, 'tape'), parcel(72, 84, ORANGE, 'tape') ] },
];

/** The moving conveyor belts behind every page. */
@Component({
  selector: 'app-belts',
  templateUrl: './belts.component.html',
  styleUrl: './belts.component.css',
  host: { 'aria-hidden': 'true' },
})
export class BeltsComponent {
  readonly depth = DEPTH;
  readonly lanes = LANES;
  readonly speed = input(1);
  private tracks = viewChildren<ElementRef<HTMLElement>>('track');

  constructor() {
    effect(() => {
      const speed = this.speed();
      // Changing the playback rate keeps each belt where it is; changing the CSS duration would make it jump.
      this.tracks().forEach(t => t.nativeElement.getAnimations().forEach(a => a.updatePlaybackRate(speed)));
    });
  }
}
