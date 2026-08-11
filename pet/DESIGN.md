# Design System: Peripheral Creature

## Direction

A quiet bioluminescent face inhabits the circular display. It feels alive through restrained breathing, blinking, and gaze rather than through decorative UI. The edge ring carries workload intensity while the face carries emotional meaning.

## Display contract

- Native canvas: 240×240 circular display.
- Important features remain inside a 204 px safe circle.
- Black-green background minimizes visual noise and power.
- Face geometry is recognizable without labels.
- Text is reserved for the desktop simulator and diagnostics, not the device's ambient scene.

## Color roles

- `calm`: aqua — low pressure and stable state.
- `attentive`: blue — normal pending activity.
- `curious`: violet — a brief incoming event.
- `busy`: amber — sustained elevated pressure.
- `saturated`: coral — high pressure or overdue work.
- `focused`: cool blue — interruption protection.
- `celebrating`: green — meaningful completion.
- `sleeping`: desaturated slate — quiet hours or absent host.

Color is never the only signal: eye shape, mouth, movement cadence, and ring behavior change with every state.

## Motion

One continuous breathing cycle establishes life. Blinks happen irregularly. Incoming events produce one bounded reaction and decay. Focus and sleep slow the system; busy states increase cadence without flashing. Reduced-motion mode freezes secondary movement while preserving state.

## Desktop simulator

The simulator is an inspection instrument, not the product UI. It places the 240×240 display at actual logical size, with inputs and resolved-scene evidence beside it. Controls must remain keyboard accessible and show the exact normalized values sent to the state engine.
