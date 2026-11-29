// Runtime state shared by animated fixtures, the player controller and the UI.
export const dyn = {
  colliders: [], // rebuilt each frame from closed doors
  emergencyOpen: {}, // door id → real time it was opened
  wheelSpin: 0, // remaining spin energy of the contest wheel
  wheelAngle: 0,
  guide: null, // [{x,z}, ...] route drawn as floor arrows
  agentsXZ: new Float32Array(0), // crowd positions for player collision
  agentsN: 0,
  lastPayment: 0,
  three: null, // { gl, scene, camera } for on-demand captures (photomaton)
}
